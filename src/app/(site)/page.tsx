import type { Metadata } from "next";
import Link from "next/link";
import { BookLink } from "@/components/site/book-link";
import { CameraLink } from "@/components/site/camera-link";
import { Circadia } from "@/components/site/circadia";
import { CuresRuban } from "@/components/site/cures";
import { HeroVideo } from "@/components/site/hero-video";
import { Photo } from "@/components/site/photo";
import { Ribbon } from "@/components/site/ribbon";
import { Steps } from "@/components/site/steps";
import { AMBIANCE, GLASS, SCANNER } from "@/content/photos";
import { publicData } from "@/lib/settings";

export const revalidate = 600;
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const { soins } = await publicData();
  const star = soins.find((s) => s.id === "korean-glass-skin");
  return (
    <>
      <section className="relative isolate overflow-clip max-lg:-mt-[5.25rem]">
        <HeroVideo />
        <div className="mx-auto flex min-h-[100lvh] max-w-[96rem] flex-col items-center justify-center px-6 pb-16 pt-28 text-center lg:py-20 lg:min-h-[33rem]">
          <h1 className="t1 max-w-[30rem]">Votre peau, au meilleur de sa lumière.</h1>
          <p className="mt-4 text-ink-soft">Soins du visage en cabinet privé, à Chêne-Bourg.</p>
          <div className="mt-8 grid w-full max-w-[16rem] gap-3.5 sm:w-auto sm:max-w-none sm:auto-cols-fr sm:grid-flow-col">
            <Link href="/soins" className="btn">Découvrir les soins</Link>
            <Link href="/skin-scanner" className="btn">Faire mon Skin Scanner</Link>
          </div>
        </div>
      </section>

      {star && (
        <section className="wrap pt-14 lg:pt-20">
          <div className="up grid items-center gap-8 p-3 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:p-4">
            <Photo src={GLASS} pos="50% 30%" alt="Cliente après un Korean Glass Skin" sizes="(min-width: 1024px) 38rem, 95vw" className="photo-nette aspect-[4/3.4] w-full rounded-[1.25rem] lg:aspect-[5/4.6]" />
            <div className="px-4 pb-8 text-center lg:px-0 lg:pb-0 lg:pr-12">
              <h2 className="t1">Korean Glass Skin</h2>
              <p className="lead mx-auto mt-4">{star.principe}</p>
              <div className="mt-6 flex justify-center"><Steps etapes={star.etapes} soin={star.id} /></div>
              <BookLink ids={[star.id]} className="btn mt-7">Réserver ce soin</BookLink>
            </div>
          </div>
        </section>
      )}

      <section className="overflow-clip pb-6 pt-16 lg:pt-24">
        <h2 className="t2 text-center">Les soins</h2>
        <p className="mx-auto mt-2 max-w-[24rem] px-6 text-center text-ink-soft">Touchez un soin pour le découvrir.</p>
        <div className="mt-2"><Ribbon /></div>
      </section>

      <section className="wrap py-14 lg:py-20">
        <div className="up grid items-center gap-8 p-3 lg:grid-cols-[1.15fr_1fr] lg:gap-14 lg:p-4">
          <Photo src={SCANNER} pos="50% 50%" alt="Visage de face pendant l’analyse du Skin Scanner" sizes="(min-width: 1024px) 38rem, 95vw" className="photo-nette aspect-[4/3.4] w-full rounded-[1.25rem] lg:order-2 lg:aspect-[5/4.6]" />
          <div className="px-4 pb-8 text-center lg:pb-0 lg:pl-12">
            <h2 className="t1">Skin Scanner</h2>
            <p className="lead mx-auto mt-4">Une photo, treize points observés : pores, éclat, taches, hydratation, ridules. Vous voyez où en est votre peau et quels soins lui répondent.</p>
            <CameraLink className="mx-auto mt-7" />
          </div>
        </div>
      </section>

      {soins.some((s) => s.cure_de) && <section className="pb-14 lg:pb-20"><CuresRuban /></section>}

      <section className="grid gap-y-10 pb-6 sm:grid-cols-3 sm:gap-x-3">
        {([["lumiere", "50% 45%", "Luminothérapie", "Incluse après chaque soin du visage.", "Masque de luminothérapie posé sur le visage pendant un soin"], ["produits", "50% 65%", "Produits Circadia", "La gamme utilisée en cabine, choisie selon votre peau.", ""], ["cabine", "50% 58%", "Cabinet privé", "Un moment au calme, à Chêne-Bourg.", "La cabine de soin de Skin Glow, à Chêne-Bourg"]] as const).map(([k, pos, t, d, alt]) => (
          <figure key={k} className="text-center">
            <div className="decor">{k === "produits" ? <Circadia className="aspect-[3/2] w-full" /> : <Photo src={AMBIANCE[k]} alt={alt} pos={pos} sizes="(min-width: 640px) 34vw, 100vw" className="photo-nette aspect-[3/2] w-full" />}</div>
            <figcaption className="mx-auto max-w-[20rem] px-5 pt-5"><h3 className="t3">{t}</h3><p className="mt-1 text-ink-soft">{d}</p></figcaption>
          </figure>
        ))}
      </section>
    </>
  );
}
