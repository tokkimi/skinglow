import type { SOINS } from "./soins";

/**
 * Avant / après de vraies clientes, avec leur accord écrit, yeux floutés. Jamais d'image créée ou retouchée.
 * Fichiers à déposer dans public/avant-apres/. La section n'apparaît que sur les soins qui ont au moins un cas.
 */
export type Cas = { titre: string; avant: string; apres: string; note?: string };
export const AVANT_APRES: Partial<Record<(typeof SOINS)[number]["id"], Cas[]>> = {};
