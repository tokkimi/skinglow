import Link from "next/link";
import { ScanPanel } from "@/components/site/scan-panel";
import { Mirror } from "@/components/site/mirror";
import { Price } from "@/components/site/price";
import { Rail } from "@/components/site/rail";
import { publicData } from "@/lib/settings";

export const revalidate = 600;

export default async function Home() {
  const { soins } = await publicData();
  const star = soins.find((s) => s.id === "korean-glass-skin");
  return (
    <>
      <section className="overflow-clip">
        <div className="wrap grid items-center gap-10 pb-16 pt-6 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-4 lg:py-10">
          <div className="max-lg:text-center">
            <h1 className="t1">Votre peau, au meilleur de sa lumière.</h1>
            <p className="lead mt-6 max-lg:mx-auto">Des soins du visage choisis après une vraie lecture de votre peau, dans un cabinet privé à Chêne-Bourg, Genève.</p>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row max-lg:justify-center">
              <Link href="/rendez-vous" className="btn btn-primary">Prendre rendez-vous</Link>
              <Link href="/skin-scanner" className="btn">Analyser ma peau</Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[25rem] max-lg:px-2 lg:max-w-[38rem]">
            <Mirror src="/portrait.webp" alt="Visage détendu, peau lisse et lumineuse" />
          </div>
        </div>
      </section>

      {star && (
        <section className="section border-t border-line bg-white">
          <div className="wrap grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={star.image} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-[1.75rem] object-cover max-lg:max-h-[30rem] lg:rounded-[2.5rem]" />
            <div>
              <h2 className="t2">Korean Glass Skin</h2>
              <p className="lead mt-5">{star.texte}</p>
              <dl className="mt-8 border-t border-line">
                {star.etapes.map((e) => (
                  <div key={e.titre} className="border-b border-line py-5 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6">
                    <dt className="font-medium">{e.titre}</dt>
                    <dd className="mt-1 text-ink-soft sm:mt-0">{e.texte}</dd>
                  </div>
                ))}
              </dl>
              <Price s={star} className="mt-7 text-xl" />
              <Link href="/rendez-vous?soins=korean-glass-skin" className="btn btn-primary mt-7 max-sm:w-full">Réserver ce soin</Link>
            </div>
          </div>
        </section>
      )}

      <section className="section overflow-clip">
        <div className="wrap">
          <Rail title="Les soins">
            {soins.filter((s) => s.id !== "korean-glass-skin").map((s) => (
              <li key={s.id}>
                <Link href={`/soins/${s.id}`} className="up group flex h-full flex-col p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="overflow-hidden rounded-[1.15rem]"><img src={s.image} alt="" loading="lazy" className="aspect-[4/3.6] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /></span>
                  <span className="flex grow flex-col px-3 pb-3 pt-5">
                    <span className="t3">{s.nom}</span>
                    <span className="mt-2 text-[0.9875rem] text-muted">{s.court}</span>
                  </span>
                </Link>
              </li>
            ))}
          </Rail>
          <Link href="/soins" className="btn max-sm:w-full">Voir tous les soins</Link>
        </div>
      </section>

      <section className="section overflow-clip border-t border-line">
        <div className="wrap grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="t2">Commencez par regarder votre peau.</h2>
            <p className="lead mt-5">Une photo, treize points observés : pores, éclat, taches, hydratation, ridules. Le Skin Scanner vous montre où regarder et vous oriente vers les soins qui y répondent.</p>
            <p className="small mt-4 max-w-md">Gratuit, sans inscription. Votre photo n’est jamais enregistrée.</p>
            <Link href="/skin-scanner" className="btn btn-primary mt-8 max-sm:w-full">Lancer le Skin Scanner</Link>
          </div>
          <ScanPanel />
        </div>
      </section>

      <section className="section border-t border-line bg-white">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div>
            <h2 className="t2">Un cabinet privé, rien que pour vous.</h2>
            <p className="lead mt-5">Chaque séance commence par votre peau : ce qu’elle montre, ce qu’elle supporte, ce que vous en attendez. Le protocole vient ensuite.</p>
            <Link href="/contact" className="btn mt-8 max-sm:w-full">Venir au cabinet</Link>
          </div>
          <dl className="border-t border-line">
            {[["Luminothérapie", "Elle est incluse après chaque soin du visage."], ["Produits Circadia", "La gamme utilisée en cabine, choisie selon votre peau."], ["Matériel à usage unique", "Lames et micro-aiguilles sont stériles et ne servent qu’une fois."]].map(([t, d]) => (
              <div key={t} className="border-b border-line py-6">
                <dt className="t3">{t}</dt>
                <dd className="mt-1.5 text-ink-soft">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
