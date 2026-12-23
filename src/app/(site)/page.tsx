import Link from "next/link";
import { CameraLink } from "@/components/site/camera-link";
import { Photo } from "@/components/site/photo";
import { Ribbon } from "@/components/site/ribbon";
import { Steps } from "@/components/site/steps";
import { publicData } from "@/lib/settings";

export const revalidate = 600;

export default async function Home() {
  const { soins } = await publicData();
  const star = soins.find((s) => s.id === "korean-glass-skin");
  return (
    <>
      <section className="hero">
        <Photo src="/accueil/portrait.webp" pos="42% 30%" alt="Femme au visage détendu, peau lumineuse" sizes="(min-width: 1024px) 70vw, 170vw" eager className="photo-nette" />
        <div className="relative z-[1] mx-auto w-full max-w-[96rem] px-6 pb-4 max-lg:-mt-3 max-lg:text-center lg:px-20 lg:pb-0">
          <h1 className="t1 max-w-[25rem] max-lg:mx-auto">Votre peau, au meilleur de sa lumière.</h1>
          <Link href="/soins" className="btn btn-primary mt-6 w-fit !shadow-none">Découvrir les soins</Link>
        </div>
      </section>

      <section className="section overflow-clip !pb-14 lg:!pb-20">
        <h2 className="t2 text-center">Les soins</h2>
        <div className="mt-3"><Ribbon /></div>
      </section>

      <div className="grid gap-2.5">
        {star && (
          <section className="band band-glass">
            <Photo src="/accueil/glass-skin.webp" pos="58% 40%" alt="Peau lisse et lumineuse, effet peau de verre" sizes="(min-width: 1024px) 70vw, 200vw" className="photo-nette" />
            <div className="relative z-[1] px-6 pb-12 text-center lg:ml-[62%] lg:max-w-[27rem] lg:p-0">
              <h2 className="t1">Korean Glass Skin</h2>
              <div className="mx-auto mt-5 max-w-[28rem]"><Steps etapes={star.etapes} /></div>
              <Link href={`/rendez-vous?soins=${star.id}`} className="btn btn-primary mt-7 !shadow-none">Réserver ce soin</Link>
            </div>
          </section>
        )}
        <section className="band band-scan">
          <Photo src="/accueil/scanner.webp" pos="52% 50%" alt="Visage analysé par le Skin Scanner" sizes="(min-width: 1024px) 65vw, 180vw" className="photo-nette" />
          <div className="relative z-[1] mx-auto w-full max-w-[96rem] px-6 pb-12 max-lg:text-center lg:px-20 lg:pb-0">
            <h2 className="t1">Skin Scanner</h2>
            <CameraLink className="mt-6 max-lg:mx-auto" />
          </div>
        </section>
        <div aria-hidden="true" className="decor grid grid-cols-3 gap-1.5 lg:gap-2.5">
          {["peau", "appareil", "cabine"].map((n) => <Photo key={n} src={`/accueil/${n}.webp`} sizes="(min-width: 1024px) 34vw, 60vw" className="photo-nette aspect-[4/5] w-full sm:aspect-[5/3]" />)}
        </div>
      </div>
    </>
  );
}
