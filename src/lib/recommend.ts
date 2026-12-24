import { carte, type Soin } from "@/content/soins";
import { MIN_CONFIDENCE, type ModuleFinding, type SkinAnalysis } from "@/lib/skin/engine";

export type Reco = { soins: { soin: Soin; pour: ModuleFinding[] }[]; flagged: ModuleFinding[]; calme: boolean; avis: boolean };

/** Les soins de la carte qui répondent le mieux à ce que montre la photo. */
export function recommend(a: SkinAnalysis, soins_: Soin[]): Reco {
  const flagged = a.modules.filter((m) => m.flagged && m.observable && m.confidence >= MIN_CONFIDENCE).sort((x, y) => y.score - x.score);
  // Un avis médical d'abord : on ne propose aucun soin.
  const avis = Boolean(a.referral) || !a.modules.some((m) => m.observable && m.confidence >= MIN_CONFIDENCE);
  // Peau enflammée ou réactive : pas d'aiguille, de lame ni de peeling.
  const calme = flagged.some((m) => ["acne", "redness", "sensitivity"].includes(m.id) && m.severity === "attention");
  if (avis) return { soins: [], flagged, calme, avis };
  const pool = carte(soins_).filter((s) => !s.cure_de && !(calme && s.intensif));
  if (!flagged.length) return { soins: pool.filter((s) => s.id === "hydraskin").map((soin) => ({ soin, pour: [] })), flagged, calme, avis };
  const soins = pool
    .map((soin) => ({ soin, pour: flagged.filter((m) => soin.cible[m.id]), score: flagged.reduce((n, m) => n + (soin.cible[m.id] ?? 0) * m.score, 0) / Math.sqrt(Math.max(1, Object.keys(soin.cible).length)) }))
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 4);
  return { soins, flagged, calme, avis };
}

/**
 * Une cure, quand une séance ne suffira sans doute pas : le soin répété répond bien à un point prioritaire, ou à deux points à la fois.
 * Une seule est proposée, la mieux adaptée. Jamais sur une peau réactive, ni quand un avis médical passe d'abord.
 */
export function cureConseillee<T extends Soin>(r: Reco, soins: T[]): { cure: T; pour: ModuleFinding[] } | null {
  if (r.avis || r.calme) return null;
  const choix = carte(soins).filter((s) => s.cure_de && !s.zones).map((cure) => {
    const cible = soins.find((s) => s.id === cure.cure_de!.soin)?.cible ?? cure.cible, pour = r.flagged.filter((m) => (cible[m.id] ?? 0) >= 2);
    return { cure, pour, score: pour.reduce((n, m) => n + cible[m.id]! * m.score, 0) / Math.sqrt(Math.max(1, Object.keys(cible).length)) };
  }).filter((x) => x.pour.length > 1 || x.pour.some((m) => m.severity === "attention")).sort((x, y) => y.score - x.score);
  return choix[0] ?? null;
}
