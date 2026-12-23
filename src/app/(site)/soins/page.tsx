import type { Metadata } from "next";
import Link from "next/link";
import { Price } from "@/components/site/price";
import { GROUPES } from "@/content/soins";
import { publicData } from "@/lib/settings";

export const revalidate = 600;
export const metadata: Metadata = { title: "Les soins", description: "Korean Glass Skin, Hydraskin, microneedling, nanoneedling, peeling BioRePeel, dermaplaning, drainage lymphatique, Hydralips : les soins de Skin Glow à Genève." };

export default async function Soins() {
  const { soins } = await publicData();
  return (
    <>
      <section className="wrap pb-6 pt-12 lg:pt-20">
        <h1 className="t1">Les soins</h1>
        <p className="lead mt-5">La luminothérapie est incluse après chaque soin du visage. Vous hésitez ? Le <Link href="/skin-scanner" className="link text-ink">Skin Scanner</Link> vous oriente en une photo.</p>
      </section>
      {GROUPES.map((g) => {
        const list = soins.filter((s) => s.groupe === g.id);
        return list.length ? (
          <section key={g.id} className="wrap py-10 lg:py-14">
            <h2 className="t2 border-t border-line pt-10">{g.titre}</h2>
            <ul className="mt-9 grid gap-7 sm:grid-cols-2 lg:grid-cols-3 lg:gap-9">
              {list.map((s) => (
                <li key={s.id}>
                  <Link href={`/soins/${s.id}`} className="up group flex h-full flex-col p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span className="overflow-hidden rounded-[1.15rem]"><img src={s.image} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /></span>
                    <span className="flex grow flex-col px-3 pb-3 pt-5">
                      <span className="t3">{s.nom}</span>
                      <span className="mt-2 text-[0.9875rem] text-ink-soft">{s.court}</span>
                      <span className="mb-5 mt-4 border-t border-line pt-4 text-[0.9375rem] text-muted"><span className="block font-medium text-ink">Pour quelles peaux</span>{s.pour}</span>
                      <Price s={s} className="mb-2 mt-auto" />
                      <span className="link w-fit max-lg:mt-1">Découvrir le soin</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
      <div className="pb-20" />
    </>
  );
}
