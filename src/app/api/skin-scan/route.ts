import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { buildAnalysis, CAPTURE_ISSUES, mergeReadings, MODULES, type CaptureIssue, type SkinAnalysis } from "@/lib/skin/engine";
import { checkOilEvidence, oilEvidenceSchema, reviewReason } from "@/lib/skin/oil-evidence";
import { systemPrompt } from "@/lib/skin/prompt";
import { record } from "@/lib/track";

export const maxDuration = 60;

const MAX_BYTES = 3.5 * 1024 * 1024;
const DAILY = Number(process.env.SKIN_SCAN_DAILY_LIMIT ?? 150);
/** Moteur de BeautyTech Studio : utilisé tant que la clé API n'est pas posée sur ce projet. */
const ENGINE = process.env.SKIN_SCAN_BACKEND_URL || "https://www.beautytech-studio.com/api/skin-scan";

const mod = z.object({ score: z.number().int(), confidence: z.number(), observable: z.boolean(), note: z.string() });
const output = z.object({
  faceDetected: z.boolean(),
  captureQuality: z.object({ usable: z.boolean(), issues: z.array(z.enum(CAPTURE_ISSUES)) }),
  skinType: z.enum(["oily", "dry", "combination", "normal", "sensitive"]),
  oilEvidence: oilEvidenceSchema,
  summary: z.string(),
  medicalReferral: z.object({ advised: z.boolean(), reason: z.string() }),
  modules: z.object(Object.fromEntries(MODULES.map((m) => [m, mod])) as Record<(typeof MODULES)[number], typeof mod>),
});

let day = "", count = 0;

/** La photo reste en mémoire le temps de la réponse : jamais écrite, jamais journalisée. */
export async function POST(request: Request) {
  if (!rateLimit(`scan:${clientIp(request)}`, 4, 600_000)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const now = new Date().toISOString().slice(0, 10);
  if (now !== day) { day = now; count = 0; }
  if (count >= DAILY) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const body = await request.json().catch(() => null);
  if (body?.consent !== true) return NextResponse.json({ error: "consent_required" }, { status: 400 });
  const match = typeof body?.image === "string" ? /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(body.image) : null;
  if (!match || (match[2].length * 3) / 4 > MAX_BYTES) return NextResponse.json({ error: "invalid_image" }, { status: 400 });
  count++;

  const { status, data } = process.env.ANTHROPIC_API_KEY ? await read(match[1], match[2]) : await viaStudio(body.image);
  const a = (data as { analysis?: SkinAnalysis }).analysis;
  // Statistique anonyme : un score et des thèmes, sans photo ni identité.
  if (a) await record(request, "scan", { data: { score: a.overallScore, concerns: a.modules.filter((m) => m.flagged).sort((x, y) => y.score - x.score).slice(0, 3).map((m) => m.id) } });
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function viaStudio(image: string) {
  try {
    const res = await fetch(ENGINE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image, locale: "fr", consent: true }), signal: AbortSignal.timeout(55_000), cache: "no-store" });
    return { status: res.status, data: (await res.json().catch(() => ({ error: "failed" }))) as object };
  } catch (e) {
    console.error("skin-scan engine", e instanceof Error ? e.name : e);
    return { status: 502, data: { error: "failed" } };
  }
}

async function read(type: string, data: string): Promise<{ status: number; data: object }> {
  try {
    const m = await new Anthropic().messages.parse(
      {
        model: process.env.SKIN_SCAN_MODEL || "claude-fable-5-2",
        max_tokens: 8000,
        output_config: { effort: "low", format: zodOutputFormat(output) },
        system: systemPrompt("French"),
        messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: `image/${type}` as "image/jpeg", data } }, { type: "text", text: "Analyse this photo." }] }],
      },
      { timeout: 50_000, maxRetries: 1 },
    );
    const out = m.stop_reason === "refusal" ? null : m.parsed_output;
    if (!out) return { status: 502, data: { error: "failed" } };
    if (!out.faceDetected) return { status: 422, data: { error: "no_face" } };
    const issues = out.captureQuality.issues.filter((i): i is CaptureIssue => (CAPTURE_ISSUES as readonly string[]).includes(i));
    if (!out.captureQuality.usable) return { status: 422, data: { error: "low_quality", issues } };
    const checked = checkOilEvidence([out], mergeReadings([MODULES.map((id) => ({ id, ...out.modules[id] }))]), true);
    return {
      status: 200,
      data: { analysis: buildAnalysis(checked.modules, { skinType: checked.skinType, summary: out.skinType === checked.skinType ? out.summary : undefined, issues, referral: (out.medicalReferral.advised && out.medicalReferral.reason) || reviewReason(checked.modules, true) }) },
    };
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return { status: 429, data: { error: "rate_limited" } };
    console.error("skin-scan", e instanceof Anthropic.APIError ? e.status : e instanceof Error ? e.name : "unknown");
    return { status: 502, data: { error: "failed" } };
  }
}
