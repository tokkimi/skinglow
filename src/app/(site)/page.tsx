import Link from "next/link";
import { CameraLink } from "@/components/site/camera-link";
import { Photo } from "@/components/site/photo";
import { Ribbon } from "@/components/site/ribbon";
import { ScanVisual } from "@/components/site/scan-visual";
import { SoinLink } from "@/components/site/soins-provider";
import { Steps } from "@/components/site/steps";
import { HERO } from "@/content/photos";
import { publicData } from "@/lib/settings";

export const revalidate = 600;

export default async function Home() {
  const { soins } = await publicData();
  const star = soins.find((s) => s.id === "korean-glass-skin");
  return (
    <>
      <section className="hero">
        <Photo src={HERO} alt="Portrait d’une femme à la peau nue, dans une lumière douce" sizes="(min-width: 1024px) 62vw, 100vw" eager />
        <div className="relative z-[1] mx-auto flex h-[calc(100svh-4.25rem)] max-h-[46rem] min-h-[31rem] w-full max-w-[96rem] flex-col justify-end px-6 pb-14 max-lg:items-center max-lg:text-center max-lg:text-white lg:h-[calc(100svh-4.75rem)] lg:max-h-[44rem] lg:justify-center lg:px-20 lg:pb-0">
          <h1 className="t1 max-w-[27rem]">Votre peau, au meilleur de sa lumière.</h1>
          <p className="mt-4 max-w-[21rem] max-lg:text-white/90">Soins du visage en cabinet privé, à Genève.</p>
          <Link href="/soins" className="btn mt-7 w-fit !shadow-none">Découvrir les soins</Link>
        </div>
      </section>

      <section className="section overflow-clip !pb-14 lg:!pb-20">
        <h2 className="t2 text-center">Les soins</h2>
        <div className="mt-3"><Ribbon /></div>
      </section>

      {star && (
        <section className="glass">
          <Photo src="/glass-skin.webp" pos="60% 50%" sizes="(min-width: 768px) 100vw, 180vw" />
          <div className="relative z-[1] mx-auto flex min-h-[34rem] w-full max-w-[96rem] flex-col items-center justify-end px-5 pb-12 text-center text-white lg:min-h-[36rem] lg:items-start lg:justify-center lg:px-20 lg:pb-0 lg:text-left">
            <h2 className="t1">Korean Glass Skin</h2>
            <p className="mt-3">La peau de verre, en trois étapes.</p>
            <div className="mt-6 w-full max-w-[30rem] lg:-ml-10"><Steps etapes={star.etapes} light /></div>
            <SoinLink id={star.id} className="btn btn-glass mt-8">Voir le soin</SoinLink>
          </div>
        </section>
      )}

      <section className="section overflow-clip">
        <div className="wrap">
          <h2 className="t2 text-center">Skin Scanner</h2>
          <div className="mx-auto mt-8 max-w-[62rem]"><ScanVisual /></div>
          <CameraLink className="mx-auto mt-9" />
        </div>
      </section>

      <section className="wrap pb-20 lg:pb-28">
        <h2 className="t2 text-center">Au cabinet</h2>
        <dl className="mt-9 grid gap-5 md:grid-cols-3 lg:gap-8">
          {[["Luminothérapie", "Incluse après chaque soin du visage."], ["Produits Circadia", "Choisis en cabine, selon votre peau."], ["Usage unique", "Lames et micro-aiguilles stériles."]].map(([t, d]) => (
            <div key={t} className="up px-6 py-8 text-center"><dt className="t3">{t}</dt><dd className="mt-1.5 text-ink-soft">{d}</dd></div>
          ))}
        </dl>
        <Link href="/contact" className="btn mx-auto mt-9 !flex w-fit">Venir au cabinet</Link>
      </section>
    </>
  );
}
