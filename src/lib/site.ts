/** L'adresse officielle du site, celle que voient les moteurs de recherche et les aperçus de partage. */
export const SITE = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");
/** Le site s'ouvre aux moteurs de recherche avec SITE_INDEXABLE=1, puis un déploiement. */
export const OUVERT = process.env.SITE_INDEXABLE === "1";

/** Un résumé pour les résultats de recherche : des phrases entières, jamais coupées en plein mot. */
export function resume(...phrases: string[]) {
  let r = "";
  for (const p of phrases.flatMap((x) => x.match(/[^.!?]+[.!?]+/g) ?? [x]).map((x) => x.trim()).filter(Boolean)) if ((r + " " + p).trim().length <= 158) r = `${r} ${p}`.trim();
  return r;
}
