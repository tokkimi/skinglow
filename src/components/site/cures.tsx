"use client";
import { chf } from "@/lib/dates";
import { Photo } from "./photo";
import { SoinLink, useSoins } from "./soins-provider";
import { BookLink } from "./book-link";

/** Les cures, mises en avant : plusieurs séances, un prix, une réservation. */
export function Cures({ className = "", titre = false, page = false }: { className?: string; titre?: boolean; page?: boolean }) {
  const T = page ? "h1" : "h2", N = page ? "h2" : "h3";
  const list = useSoins().soins.filter((s) => s.cure_de && !s.zone_de);
  if (!list.length) return null;
  return (
    <div className={className}>
      {titre && <><T className="t2 text-center">Les cures</T><p className="mx-auto mt-2 max-w-[26rem] text-center text-ink-soft">Un résultat qui se construit de séance en séance.</p></>}
      <ul className={`grid gap-6 ${list.length % 3 === 1 || list.length === 2 ? "lg:mx-auto lg:max-w-[56rem] lg:grid-cols-2" : "lg:grid-cols-3"} lg:gap-8 ${titre ? "mt-7" : ""}`}>
        {list.map((s) => (
          <li key={s.id} className="up flex flex-col p-3 sm:max-lg:grid sm:max-lg:grid-cols-[2fr_3fr] sm:max-lg:items-center sm:max-lg:gap-7">
            <SoinLink id={s.id} tabIndex={-1} aria-hidden className="block overflow-hidden rounded-[1.25rem]"><Photo src={s.image} pos={s.pos} sizes="(min-width: 1024px) 24rem, (min-width: 640px) 36vw, 92vw" className="aspect-[4/3] w-full sm:max-lg:aspect-[4/5]" /></SoinLink>
            <div className="flex grow flex-col px-4 pb-5 pt-6 text-center sm:max-lg:px-0 sm:max-lg:py-4 sm:max-lg:pr-5 sm:max-lg:text-left">
              <N className="t2 !text-[1.375rem]">{s.nom}</N>
              <p className="mt-2 text-ink-soft">{s.court}</p>
              <p className="mt-4">{s.zones && <span className="small">dès </span>}<span className="font-title text-[1.625rem]">{chf(Number(s.promo ?? s.price))}</span> <span className="small">les {s.cure_de!.seances} séances</span></p>
              {s.promo != null && <p className="small mt-0.5">Soit {chf(Number(s.price) - Number(s.promo))} de moins qu’à l’unité</p>}
              <div className="mt-auto grid grid-cols-2 gap-3 pt-5"><BookLink ids={[s.id]} className="btn btn-primary">Réserver</BookLink><SoinLink id={s.id} className="btn">Découvrir</SoinLink></div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
