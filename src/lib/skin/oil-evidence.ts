import { z } from "zod";
import type { RawModule, SkinType } from "./engine";

const region = z.object({
  appearance: z.enum(["diffuseSheen", "noDiffuseSheen", "uncertain"]),
  confidence: z.number().min(0).max(1),
  evidence: z.string().max(300),
});
export const oilEvidenceSchema = z.object({
  tZone: region,
  cheeks: region,
  confounded: z.boolean(),
});
export type OilEvidence = z.infer<typeof oilEvidenceSchema>;
type Reading = { skinType: SkinType; oilEvidence: OilEvidence };

/** Cosmetic scores cannot grade disease. Marked inflammatory signs require human review. */
export function reviewReason(modules: RawModule[], french: boolean) {
  const marked = modules.some((m) => m.observable && m.confidence >= 0.7 &&
    ((m.id === "acne" && m.score >= 7) || (m.id === "redness" && m.score >= 8)));
  return marked ? (french ? "Des signes inflammatoires marqués sont visibles. Demandez un avis professionnel avant de choisir un soin ; cette photo ne permet pas d’en déterminer la cause ni la gravité médicale." : "Marked inflammatory signs are visible. Seek professional advice before choosing a treatment; this photo cannot establish their cause or medical severity.") : undefined;
}

/** Appearance only, not a measurement of sebum or a diagnosis of a permanent skin type. */
export function checkOilEvidence(readings: Reading[], modules: RawModule[], french = true) {
  const assessed = readings.map((reading) => {
    const evidence = reading.oilEvidence;
    const clear = !evidence.confounded &&
      [evidence.tZone, evidence.cheeks].every((r) => r.confidence >= 0.7 && r.evidence.trim().length >= 8 && r.appearance !== "uncertain");
    if (!clear) return undefined;
    const t = evidence.tZone.appearance === "diffuseSheen";
    const c = evidence.cheeks.appearance === "diffuseSheen";
    // Mixed means different regional appearances, NOT oiliness plus a global dryness score.
    if (t && c && reading.skinType === "oily") return "oily" as const;
    if (t && !c && reading.skinType === "combination") return "combination" as const;
    if (!t && !c && ["normal", "dry", "sensitive"].includes(reading.skinType)) return reading.skinType;
    return undefined;
  });
  const votes = new Map<SkinType, number>();
  for (const type of assessed) if (type) votes.set(type, (votes.get(type) ?? 0) + 1);
  const winner = [...votes].sort((a, b) => b[1] - a[1])[0];
  let skinType = winner && winner[1] > readings.length / 2 ? winner[0] : undefined;
  const oil = modules.find((m) => m.id === "oiliness");
  if ((skinType === "oily" || skinType === "combination") &&
    (!oil?.observable || oil.confidence < 0.7 || oil.score < 4)) skinType = undefined;
  const confirmedOil = skinType === "oily" || skinType === "combination";
  const corrected = modules.map((m) => {
    if (m.id !== "oiliness" || confirmedOil || (skinType && m.score <= 2)) return m;
    return { ...m, observable: false, confidence: Math.min(m.confidence, 0.39),
      note: french ? "La photo ne permet pas de distinguer de manière fiable les reflets, les produits appliqués et une brillance diffuse. Aucun excès de sébum n’est établi." :
      "This photo cannot reliably distinguish reflections, applied products and diffuse shine. Excess sebum is not established." };
  });
  return { skinType, modules: corrected };
}

