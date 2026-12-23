"use client";
import { usePathname } from "next/navigation";
import { AVIS, GOOGLE } from "@/content/avis";
import { AvisRuban } from "./avis-ruban";

const Etoiles = ({ className = "" }: { className?: string }) => (
  <span className={`inline-flex gap-0.5 text-cocoa ${className}`} role="img" aria-label="5 étoiles sur 5">
    {[0, 1, 2, 3, 4].map((i) => <svg key={i} viewBox="0 0 20 20" className="size-[0.95rem]" fill="currentColor" aria-hidden="true"><path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" /></svg>)}
  </span>
);
/** Pages de tâche ou de texte légal : on n'y ajoute rien. */
const SANS = /^\/(rendez-vous|mon-espace|rdv|cgv|cgu|confidentialite|mentions-legales)/;

export function Avis() {
  if (SANS.test(usePathname())) return null;
  return (
    <section aria-labelledby="avis-titre" className="border-t border-line pb-16 pt-14 lg:pb-20">
      <div className="wrap text-center">
        <h2 id="avis-titre" className="t2">Elles en parlent</h2>
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-ink-soft"><Etoiles /><span>{GOOGLE.note} sur 5, {GOOGLE.nombre} avis Google</span></p>
      </div>
      <AvisRuban cartes={AVIS.map((a) => ({ id: a.nom, carte: <>
        <Etoiles />
        <blockquote className="mt-3.5 grow">« {a.extrait} »</blockquote>
        <p className="small mt-4">{a.nom}, sur Google</p>
      </> }))} />
      <div className="flex flex-wrap justify-center gap-x-7 gap-y-3 px-5 text-[0.875rem]"><a href={GOOGLE.lire} target="_blank" rel="noopener noreferrer" className="link">Lire tous les avis</a><a href={GOOGLE.ecrire} target="_blank" rel="noopener noreferrer" className="link">Laisser un avis</a></div>
    </section>
  );
}
