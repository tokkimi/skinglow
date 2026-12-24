import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { DEMO } from "@/lib/db";
import { lire } from "@/lib/lecture";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 120;
const non = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** Lit un document du cabinet. La photo reste en mémoire le temps de la réponse, elle n'est ni gardée ni journalisée. */
export async function POST(request: Request) {
  if (DEMO || !(await isAdmin())) return non("Reconnectez-vous à l’administration.", 401);
  if (!process.env.ANTHROPIC_API_KEY) return non("La lecture automatique n’est pas encore activée.", 503);
  if (!rateLimit("lire", 80, 3600_000)) return non("Beaucoup de documents d’un coup. Reprenez dans une heure.", 429);
  const b = (await request.json().catch(() => null)) as { image?: string; texte?: string } | null;
  const m = typeof b?.image === "string" ? /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(b.image) : null;
  if (!m && !(typeof b?.texte === "string" && b.texte.length < 60_000)) return non("Ce fichier ne peut pas être lu.", 400);
  try { return NextResponse.json(await lire(m ? { type: m[1] as "jpeg", data: m[2] } : { texte: b!.texte! }), { headers: { "Cache-Control": "no-store" } }); }
  catch (e) {
    console.error("lire", e instanceof Anthropic.APIError ? e.status : e instanceof Error ? e.message : "inconnu");
    return non(e instanceof Anthropic.RateLimitError ? "Le service est très demandé. Réessayez dans une minute." : "La lecture n’a pas abouti. Réessayez, avec une photo bien nette et à plat.", 502);
  }
}
