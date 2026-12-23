import type { SOINS } from "./soins";

/** Reels du compte @skinglowgeneva, par soin. Un Reel « limité par âge » ne peut pas être lu hors d'Instagram. */
export const REELS: Partial<Record<(typeof SOINS)[number]["id"], string>> = { hydraskin: "DfXpli6OkKG" };
