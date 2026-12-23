import type { SOINS } from "./soins";

/**
 * Avant / après de vraies clientes, photos fournies par Skin Glow : recadrées, redressées et rendues plus nettes, avec le même réglage
 * sur l'avant et l'après. Toutes au même format carré, cadrées sous les yeux.
 * Fichiers dans public/avant-apres/. La section n'apparaît que sur les soins qui ont au moins un cas.
 */
export type Cas = { titre: string; avant: string; apres: string; note?: string };
const paire = (f: string) => ({ avant: `/avant-apres/${f}-avant.webp`, apres: `/avant-apres/${f}-apres.webp` });
export const AVANT_APRES: Partial<Record<(typeof SOINS)[number]["id"], Cas[]>> = {
  "korean-glass-skin": [{ titre: "Éclat", ...paire("glass-skin") }],
  hydraskin: [
    { titre: "Points noirs", ...paire("hydraskin-pores"), note: "Hydraskin suivi d’une extraction manuelle." },
    { titre: "Teint", ...paire("hydraskin-eclat"), note: "Hydraskin associé à Hydralips." },
    { titre: "Éclat", ...paire("hydraskin-lumiere") },
  ],
  biorepeel: [{ titre: "Grain de peau", ...paire("biorepeel"), note: "Après trois séances de peeling." }],
  hydralips: [{ titre: "Lèvres", ...paire("hydralips") }],
};
