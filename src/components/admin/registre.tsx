"use client";
import { inscrire } from "@/content/soins";
/** Fait connaître aux écrans de l'admin le nom des prestations ajoutées, même retirées depuis. */
export function Registre({ noms, children }: { noms: { id: string; nom: string }[]; children: React.ReactNode }) { inscrire(noms); return children; }
