import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Price } from "@/components/site/price";
import { SOINS, soin } from "@/content/soins";
import { publicData } from "@/lib/settings";

export const revalidate = 600;
export const generateStaticParams = () => SOINS.map((s) => ({ slug: s.id }));
export async function generateMetadata({ params }: PageProps<"/soins/[slug]">): Promise<Metadata> {
  const s = soin((await params).slug);
  return s ? { title: `${s.nom} à Genève`, description: `${s.court} ${s.texte}`.slice(0, 155) } : {};
}

export default async function SoinPage({ params }: PageProps<"/soins/[slug]">) {
  const { slug } = await params;
  const { soins } = await publicData();
  const s = soins.find((x) => x.id === slug);
  if (!s) notFound();
  const next = soins.filter((x) => x.id !== s.id && x.groupe === s.groupe).slice(0, 3);
  return (
    <>
      <section className="wrap grid items-center gap-9 pb-14 pt-6 lg:grid-cols-2 lg:gap-20 lg:py-16">
        <div className="up p-3 lg:order-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.image} alt="" className="aspect-[4/3.3] w-full rounded-[1.15rem] object-cover" />
        </div>
        <div>
          <Link href="/soins" className="link small">Tous les soins</Link>
          <h1 className="t1 mt-4">{s.nom}</h1>
          <p className="lead mt-5">{s.texte}</p>
          <Price s={s} className="mt-6 text-xl" />
          <Link href={`/rendez-vous?soins=${s.id}`} className="btn btn-primary mt-8 max-sm:w-full">Réserver ce soin</Link>
        </div>
      </section>
      <section className="section border-t border-line bg-white">
        <div className="wrap grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="t2">Comment ça agit</h2>
            <p className="lead mt-5">{s.principe}</p>
            <h2 className="t3 mt-10">Pour quelles peaux</h2>
            <p className="mt-3 max-w-xl text-ink-soft">{s.pour}</p>
          </div>
          <div>
            {s.detail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.detail} alt="" loading="lazy" className="mb-9 aspect-[4/3] w-full rounded-[1.75rem] object-cover" />
            )}
            <h2 className="t3">Ce que l’on recherche</h2>
            <ul className="mt-3 border-t border-line text-ink-soft">{s.resultats.map((r) => <li key={r} className="border-b border-line py-3">{r}</li>)}</ul>
            <p className="small mt-4">Les résultats varient d’une peau à l’autre.</p>
          </div>
        </div>
      </section>
      <section className="section wrap">
        <h2 className="t2">Pendant la séance</h2>
        <ol className="mt-9 grid gap-6 md:auto-cols-fr md:grid-flow-col">
          {s.etapes.map((e) => <li key={e.titre} className="up p-7"><h3 className="t3">{e.titre}</h3><p className="mt-2.5 text-ink-soft">{e.texte}</p></li>)}
        </ol>
        <dl className="mt-14 grid gap-x-14 border-t border-line md:grid-cols-3">
          {[["Rythme conseillé", s.rythme], ["Après le soin", s.apres], ["Précautions", s.deconseille]].map(([t, d]) => <div key={t} className="border-line pt-6 max-md:border-b max-md:pb-6"><dt className="font-medium">{t}</dt><dd className="mt-1.5 text-ink-soft">{d}</dd></div>)}
        </dl>
        <Link href={`/rendez-vous?soins=${s.id}`} className="btn btn-primary mt-12 max-sm:w-full">Réserver ce soin</Link>
      </section>
      {next.length > 0 && (
        <section className="wrap border-t border-line pb-24 pt-16">
          <h2 className="t2">Dans le même esprit</h2>
          <ul className="mt-8 grid gap-5 lg:grid-cols-3">
            {next.map((n) => (
              <li key={n.id}>
                <Link href={`/soins/${n.id}`} className="up grid grid-cols-[6.5rem_1fr] items-center gap-5 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={n.image} alt="" loading="lazy" className="aspect-square w-full rounded-[1.15rem] object-cover" />
                  <span className="t3 pr-3 !text-[1.3rem]">{n.nom}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
