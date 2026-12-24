import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookLink } from "@/components/site/book-link";
import { Photo } from "@/components/site/photo";
import { Price } from "@/components/site/price";
import { Steps } from "@/components/site/steps";
import { WishButton } from "@/components/site/soins-provider";
import { BeforeAfter } from "@/components/site/before-after";
import { Reel } from "@/components/site/reel";
import { REELS } from "@/content/reels";
import { AVANT_APRES } from "@/content/avant-apres";
import { PHOTOS } from "@/content/photos";
import { carte, SOINS } from "@/content/soins";
import { chf } from "@/lib/dates";
import { publicData } from "@/lib/settings";
import { resume } from "@/lib/site";
import { DonneesSoin } from "@/components/site/donnees";

export const revalidate = 600;
export const generateStaticParams = () => carte(SOINS).map((s) => ({ slug: s.id }));
export async function generateMetadata({ params }: PageProps<"/soins/[slug]">): Promise<Metadata> {
  const { slug } = await params, s = (await publicData()).soins.find((x) => x.id === slug);
  return s ? { title: `${s.nom} à Genève`, description: resume(s.court, "Cabinet privé à Chêne-Bourg, réservation en ligne.", s.texte), alternates: { canonical: `/soins/${s.id}` } } : {};
}

export default async function SoinPage({ params }: PageProps<"/soins/[slug]">) {
  const { slug } = await params;
  const { soins } = await publicData();
  const s = soins.find((x) => x.id === slug && !x.zone_de);
  if (!s) notFound();
  const photo = PHOTOS[s.id as keyof typeof PHOTOS] as (typeof PHOTOS)[keyof typeof PHOTOS] | undefined, seance = photo && "soin" in photo ? photo.soin : null, cas = AVANT_APRES[s.id] ?? [];
  const cure = soins.find((x) => x.cure_de?.soin === s.id);
  const zones = s.zones?.map((z) => soins.find((x) => x.id === z)).filter((z) => z != null);
  const next = carte(soins).filter((x) => x.id !== s.id && x.groupe === s.groupe).slice(0, 3);
  return (
    <>
      <DonneesSoin s={s} zones={zones ?? []} liste={s.cure_de ? { nom: "Les cures", url: "/cures" } : { nom: "Les soins", url: "/soins" }} />
      <section className="wrap grid items-center gap-9 pb-14 pt-6 lg:grid-cols-2 lg:gap-20 lg:py-16">
        <div className="up mx-auto w-full max-w-[27rem] p-3 lg:order-2">
          <Photo src={s.image} pos={s.pos} alt={`${s.nom} chez Skin Glow, à Genève`} sizes="(min-width: 1024px) 26rem, 92vw" eager className="aspect-[4/5] w-full rounded-[1.15rem]" />
        </div>
        <div>
          <Link href={s.cure_de ? "/cures" : "/soins"} className="link small">{s.cure_de ? "Toutes les cures" : "Tous les soins"}</Link>
          <h1 className="t1 mt-4">{s.nom}</h1>
          <p className="lead mt-5">{s.texte}</p>
          {zones ? (
            <table className="mt-6 w-full max-w-[27rem] border-t border-line text-left">
              <thead className="small"><tr><th className="py-2.5 font-normal">Zone</th><th className="py-2.5 text-right font-normal">{s.cure_de ? "À l’unité" : "Séance"}</th><th className="py-2.5 text-right font-normal">Cure de 3</th></tr></thead>
              <tbody>{zones.map((z) => { const c = s.cure_de ? z : soins.find((x) => x.cure_de?.soin === z.id); return <tr key={z.id} className="border-t border-line"><th className="py-3 font-normal">{z.zone}</th><td className="py-3 text-right">{z.price == null ? "Sur devis" : s.cure_de ? <s className="text-muted">{chf(Number(z.price))}</s> : chf(Number(z.promo ?? z.price))}</td><td className="py-3 text-right font-medium">{c?.price != null && chf(Number(c.promo ?? c.price))}</td></tr>; })}</tbody>
              <caption className="small caption-bottom border-t border-line pt-3 text-left">Autres zones du corps : <Link href="/contact" className="link">sur devis personnalisé</Link>.</caption>
            </table>
          ) : <Price s={s} plus className="mt-4" />}
          <div className="mt-7 flex items-center gap-4"><BookLink ids={[s.id]} className="btn btn-primary max-sm:grow">Prendre rendez-vous</BookLink><WishButton id={s.id} className="!size-[2.875rem] shadow-[var(--up-sm)]" /></div>
          {cure && (
            <Link href={`/soins/${cure.id}`} className="up mt-8 flex items-center justify-between gap-5 px-6 py-5">
              <span><span className="t3 block">En cure de {cure.cure_de!.seances} séances</span><Price s={cure} className="mt-1" /></span>
              <span className="link shrink-0 text-[0.875rem]">Voir la cure</span>
            </Link>
          )}
        </div>
      </section>
      {s.principe && (
      <section className="section border-t border-line bg-white">
        <div className="wrap grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            {seance && <Photo src={seance} pos="50% 35%" alt={`${s.nom} en séance`} sizes="(min-width: 1024px) 26rem, 92vw" className="mb-10 aspect-[5/4] w-full max-w-[27rem] rounded-[1.35rem]" />}
            <h2 className="t2">Comment ça agit</h2>
            <p className="lead mt-5">{s.principe}</p>
            <h2 className="t3 mt-10">{s.cheveux ? "Pour qui" : "Pour quelles peaux"}</h2>
            <p className="mt-3 max-w-xl text-ink-soft">{s.pour}</p>
          </div>
          <div>
            <h2 className="t3">Ce que l’on recherche</h2>
            <ul className="mt-3 border-t border-line text-ink-soft">{s.resultats.map((r) => <li key={r} className="border-b border-line py-3">{r}</li>)}</ul>
            <p className="small mt-4">Les résultats varient d’une personne à l’autre.</p>
          </div>
        </div>
      </section>
      )}
      {cas.length > 0 && <section className="section wrap !pb-0"><h2 className="t2 mb-7 text-center">Avant, après</h2><BeforeAfter cas={cas} /></section>}
      {REELS[s.id] && <section className="section wrap !pb-0"><h2 className="t2 mb-7 text-center">Le rituel en vidéo</h2><Reel code={REELS[s.id]!} image={seance ?? s.image} nom={s.nom} /></section>}
      <section className="section wrap">
        {s.etapes.length > 0 && <><h2 className="t2 text-center">{s.cure_de ? `La cure en ${s.etapes.length} séances` : `Le soin en ${s.etapes.length} étapes`}</h2>
        <div className="mt-7 flex justify-center"><Steps etapes={s.etapes} soin={s.id} /></div></>}
        <dl className="mt-14 grid gap-x-14 border-t border-line md:grid-cols-3">
          {[["Rythme conseillé", s.rythme], ["Après le soin", s.apres], ["Précautions", s.deconseille]].filter(([, d]) => d).map(([t, d]) => <div key={t} className="border-line pt-6 max-md:border-b max-md:pb-6"><dt className="font-medium">{t}</dt><dd className="mt-1.5 text-ink-soft">{d}</dd></div>)}
        </dl>
        <BookLink ids={[s.id]} className="btn btn-primary mt-12 max-sm:w-full">{s.cure_de ? "Réserver ma cure" : "Réserver ce soin"}</BookLink>
      </section>
      {next.length > 0 && (
        <section className="wrap border-t border-line pb-24 pt-16">
          <h2 className="t2">Dans le même esprit</h2>
          <ul className="mt-8 grid gap-5 lg:grid-cols-3">
            {next.map((n) => (
              <li key={n.id}>
                <Link href={`/soins/${n.id}`} className="up grid grid-cols-[6.5rem_1fr] items-center gap-5 p-3">
                  <Photo src={n.image} pos={n.pos} sizes="6rem" className="aspect-square w-full rounded-[1.15rem]" />
                  <span className="t3 pr-3 ">{n.nom}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
