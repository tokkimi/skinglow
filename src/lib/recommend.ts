import { SOINS, type Soin } from "@/content/soins";
import { MIN_CONFIDENCE, type ModuleFinding, type SkinAnalysis } from "@/lib/skin/engine";

export type Reco = { soins: { soin: Soin; pour: ModuleFinding[] }[]; flagged: ModuleFinding[]; calme: boolean; avis: boolean };

/** Les soins de la carte qui répondent le mieux à ce que montre la photo. */
export function recommend(a: SkinAnalysis, visible: string[]): Reco {
  const flagged = a.modules.filter((m) => m.flagged && m.observable && m.confidence >= MIN_CONFIDENCE).sort((x, y) => y.score - x.score);
  // Un avis médical d'abord : on ne propose aucun soin.
  const avis = Boolean(a.referral) || !a.modules.some((m) => m.observable && m.confidence >= MIN_CONFIDENCE);
  // Peau enflammée ou réactive : pas d'aiguille, de lame ni de peeling.
  const calme = flagged.some((m) => ["acne", "redness", "sensitivity"].includes(m.id) && m.severity === "attention");
  if (avis) return { soins: [], flagged, calme, avis };
  const pool = SOINS.filter((s) => visible.includes(s.id) && !(calme && s.intensif));
  if (!flagged.length) return { soins: pool.filter((s) => s.id === "hydraskin").map((soin) => ({ soin, pour: [] })), flagged, calme, avis };
  const soins = pool
    .map((soin) => ({ soin, pour: flagged.filter((m) => soin.cible[m.id]), score: flagged.reduce((n, m) => n + (soin.cible[m.id] ?? 0) * m.score, 0) / Math.sqrt(Math.max(1, Object.keys(soin.cible).length)) }))
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 4);
  return { soins, flagged, calme, avis };
}
