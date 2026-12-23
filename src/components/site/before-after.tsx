"use client";
import Image from "next/image";
import { useState } from "react";
import type { Cas } from "@/content/avant-apres";

/** La ligne suit le doigt : à gauche l'avant, à droite l'après. Le curseur natif garde le clavier et les lecteurs d'écran. */
export function BeforeAfter({ cas }: { cas: Cas[] }) {
  const [i, setI] = useState(0), [x, setX] = useState(50);
  const c = cas[i];
  const img = (src: string, alt: string) => <Image src={src} alt={alt} fill quality={90} sizes="(min-width: 1024px) 40rem, 94vw" draggable={false} className="select-none object-cover" />;
  return (
    <div className="mx-auto max-w-[40rem]">
      <div className="up p-2.5">
        <div className="relative aspect-[4/3.6] touch-pan-y overflow-hidden rounded-[1.35rem] bg-sand">
          {img(c.apres, `Après, ${c.titre}`)}
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}>{img(c.avant, `Avant, ${c.titre}`)}</div>
          <span className={`pointer-events-none absolute left-3.5 top-3.5 rounded-full bg-bg px-3.5 py-1.5 text-[0.8125rem] transition-opacity ${x < 18 ? "opacity-0" : ""}`}>Avant</span>
          <span className={`pointer-events-none absolute right-3.5 top-3.5 rounded-full bg-bg px-3.5 py-1.5 text-[0.8125rem] transition-opacity ${x > 82 ? "opacity-0" : ""}`}>Après</span>
          <input type="range" min={0} max={100} step={0.5} value={x} onChange={(e) => setX(Number(e.target.value))} aria-label="Déplacer la ligne entre l’avant et l’après" className="peer absolute inset-0 z-10 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
          <span className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-bg" style={{ left: `${x}%` }} aria-hidden="true" />
          <span className="pointer-events-none absolute top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-bg text-cocoa shadow-[0_4px_16px_rgba(69,34,15,.28)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cocoa" style={{ left: `${x}%` }} aria-hidden="true">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></svg>
          </span>
        </div>
      </div>
      {cas.length > 1 && <div className="mt-5 grid auto-cols-fr grid-flow-col gap-3">{cas.map((k, n) => <button key={k.titre} type="button" aria-pressed={n === i} onClick={() => { setI(n); setX(50); }} className="pick min-h-11 !rounded-full px-2 text-[0.8125rem]">{k.titre}</button>)}</div>}
      <p className="small mt-4 text-center">{c.note ? `${c.note} ` : ""}Clientes de Skin Glow, photos non retouchées, publiées avec leur accord. Les résultats varient d’une peau à l’autre.</p>
    </div>
  );
}
