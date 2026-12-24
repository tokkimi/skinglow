"use client";
import { useMemo, useState } from "react";
import type { Groupe } from "@/content/soins";
import type { ModuleId } from "@/lib/skin/engine";
import { Cures } from "./cures";
import { Photo } from "./photo";
import { Price } from "./price";
import { SoinLink, useSoins, WishButton } from "./soins-provider";

const ONGLETS: { id: Groupe | "tous"; nom: string }[] = [{ id: "tous", nom: "Tous" }, { id: "cures", nom: "Cures" }, { id: "complets", nom: "Complets" }, { id: "texture", nom: "Texture" }, { id: "cibles", nom: "Ciblés" }];
const BESOINS: [string, ModuleId[]][] = [["Éclat", ["radiance"]], ["Hydratation", ["dryness"]], ["Pores et points noirs", ["pores", "blackheads", "oiliness"]], ["Taches", ["spots"]], ["Rides", ["wrinkles"]], ["Acné et cicatrices", ["acne", "acneScars"]], ["Grain de peau", ["texture"]], ["Cernes", ["darkCircles"]]];

export function Catalogue() {
  const { soins } = useSoins();
  const [groupe, setGroupe] = useState<Groupe | "tous">("tous");
  const [besoin, setBesoin] = useState("");
  const [tri, setTri] = useState("");
  const priced = soins.filter((s) => s.price != null).length > 1;
  const list = useMemo(() => {
    const ids = BESOINS.find(([n]) => n === besoin)?.[1];
    const note = (s: (typeof soins)[number]) => Math.max(0, ...(ids ?? []).map((i) => s.cible[i] ?? 0));
    const prix = (s: (typeof soins)[number]) => s.promo ?? s.price ?? Infinity;
    const l = soins.filter((s) => (groupe === "tous" ? !s.cure_de : s.groupe === groupe) && (!ids || note(s) > 0));
    if (tri === "nom") l.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    else if (tri === "prix+") l.sort((a, b) => prix(a) - prix(b));
    else if (tri === "prix-") l.sort((a, b) => (Number.isFinite(prix(b)) ? prix(b) : -1) - (Number.isFinite(prix(a)) ? prix(a) : -1));
    else if (ids) l.sort((a, b) => note(b) - note(a));
    return l;
  }, [soins, groupe, besoin, tri]);
  return (
    <section className="wrap pb-24 pt-9">
      <h1 className="t2 text-center">Les soins</h1>
      <p className="small mt-1.5 text-center">Luminothérapie incluse après chaque soin du visage</p>
      <p className="sr-only" role="status">{list.length} soins affichés</p>
      <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="grid grid-cols-5 gap-1.5 sm:gap-3.5 lg:max-w-[36rem]">
          {ONGLETS.map((o) => <button key={o.id} type="button" aria-pressed={groupe === o.id} onClick={() => setGroupe(o.id)} className="pick h-11 !rounded-full px-0.5 text-[0.75rem] sm:text-[0.8125rem]">{o.nom}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:w-[25rem]">
          <select aria-label="Trier par besoin de peau" className="field field-tri" value={besoin} onChange={(e) => setBesoin(e.target.value)}><option value="">Ma peau</option>{BESOINS.map(([n]) => <option key={n}>{n}</option>)}</select>
          <select aria-label="Trier les soins" className="field field-tri" value={tri} onChange={(e) => setTri(e.target.value)}><option value="">Trier</option><option value="nom">Nom, A à Z</option>{priced && <><option value="prix+">Prix croissant</option><option value="prix-">Prix décroissant</option></>}</select>
        </div>
      </div>
      {(groupe === "cures" || (groupe === "tous" && !besoin && !tri)) && <Cures className="mt-9" titre={groupe === "tous"} />}
      {groupe !== "cures" && <ul className="mt-9 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 sm:gap-8 lg:grid-cols-4 lg:gap-10">
        {list.map((s) => (
          <li key={s.id} className="relative">
            <SoinLink id={s.id} className="up group flex h-full flex-col p-2 !rounded-[1.35rem]">
              <span className="block aspect-square overflow-hidden rounded-[1rem]"><Photo src={s.image} pos={s.pos} sizes="(min-width: 1280px) 15rem, (min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw" className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" /></span>
              <span className="flex grow flex-col px-2 pb-3 pt-3.5">
                <span className="t3">{s.nom}</span>
                <span className="small mt-1 line-clamp-2">{s.court}</span>
                <Price s={s} className="mt-2 !gap-x-1.5 text-[0.8125rem]" />
              </span>
            </SoinLink>
            <WishButton id={s.id} className="absolute right-3.5 top-3.5 !size-10" />
          </li>
        ))}
      </ul>}
      {!list.length && <p className="py-16 text-center text-muted">Aucun soin ne correspond à ces deux choix.</p>}
    </section>
  );
}
