import type { Metadata } from "next";
import { Cures } from "@/components/site/cures";

export const revalidate = 600;
export const metadata: Metadata = { title: "Cures de soins à Genève", description: "Cures de 3 séances à Genève : microneedling, peeling BioRePeel, Body Peel et Hair Restore. Un tarif avantageux et un résultat qui se construit pas à pas.", alternates: { canonical: "/cures" } };

const ETAPES = [
  ["Vous réservez la première séance", "Choisissez votre cure et votre horaire en ligne, comme pour un soin."],
  ["On fixe la suite ensemble", "Les dates suivantes se décident au cabinet, selon la réaction de votre peau ou de votre cuir chevelu."],
  ["On suit l’évolution", "Chaque séance s’adapte à la précédente, et on fait le point à la fin."],
];

export default function CuresPage() {
  return (
    <div className="wrap pb-24 pt-9 lg:pt-14">
      <Cures titre page />
      <section className="mt-16 border-t border-line pt-12 lg:mt-20">
        <h2 className="t2 text-center">Comment se passe une cure</h2>
        <ul className="mt-8 grid gap-7 text-center md:grid-cols-3 md:gap-12">
          {ETAPES.map(([t, d]) => <li key={t}><h3 className="t3">{t}</h3><p className="mx-auto mt-1.5 max-w-[22rem] text-ink-soft">{d}</p></li>)}
        </ul>
      </section>
    </div>
  );
}
