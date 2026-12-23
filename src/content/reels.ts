import type { SOINS } from "./soins";

/** Reels du compte @skinglowgeneva, par soin. Un Reel « limité par âge » ne peut pas être lu hors d'Instagram. */
export const REELS: Partial<Record<(typeof SOINS)[number]["id"], string>> = { hydraskin: "DfXpli6OkKG", "skin-glow-hair-restore": "DhLymYWOKEW" };
/** Ceux qu'Instagram refuse de lire ailleurs que chez lui : le bouton ouvre la vidéo sur Instagram. */
export const REELS_EXTERNES = ["DhLymYWOKEW"];
