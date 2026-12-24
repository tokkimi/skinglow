"use client";
import { useEffect, useRef, useState } from "react";
import { BookLink } from "./book-link";
import { Close } from "./icons";
import { Price } from "./price";
import { useSoins } from "./soins-provider";

type Etape = { titre: string; texte: string };

/** Les étapes d'un soin : une petite boule vivante par étape, qui ouvre son explication. */
export function Steps({ etapes, soin }: { etapes: Etape[]; soin: string }) {
  const { soins } = useSoins();
  const [at, setAt] = useState<number | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const e = at == null ? null : etapes[at];
  // Une étape peut être elle-même un soin de la carte : on montre alors sa vraie description.
  const s = e && soins.find((x) => x.nom === e.titre);
  useEffect(() => { if (at != null) ref.current?.showModal(); }, [at]);
  return (
    <>
      <ol className={`grid w-full max-w-[28rem] ${etapes.length > 3 ? "grid-cols-2 gap-y-5 sm:grid-cols-4" : ""}`} style={etapes.length > 3 ? undefined : { gridTemplateColumns: `repeat(${etapes.length}, minmax(0, 1fr))` }}>
        {etapes.map((x, i) => (
          <li key={x.titre}>
            <button type="button" aria-haspopup="dialog" onClick={() => setAt(i)} className="flex w-full flex-col items-center px-1 text-center">
              <span className="ball-box" aria-hidden="true"><span className="ball" style={{ animationDelay: `${i * 0.42}s` }} /><span className="ball-shadow" style={{ animationDelay: `${i * 0.42}s` }} /></span>
              <span className="mt-2 text-[0.8125rem] leading-snug">{x.titre}</span>
            </button>
          </li>
        ))}
      </ol>
      <dialog ref={ref} onClose={(ev) => { ev.stopPropagation(); setAt(null); }} onClick={(ev) => ev.target === ref.current && ref.current?.close()} aria-labelledby="etape" className="fiche m-auto max-h-[88dvh] w-[min(25rem,calc(100vw-2.5rem))] overflow-y-auto rounded-[1.8rem] bg-bg p-0 text-center text-ink">
        {e && (
          <div className="relative px-7 pb-8 pt-9 sm:px-9">
            <button type="button" aria-label="Fermer" onClick={() => ref.current?.close()} className="croix absolute right-3 top-3"><Close /></button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Skin Glow Geneva" width={1246} height={836} className="mx-auto h-auto w-32" />
            <h3 id="etape" className="t2 mt-6 !text-[1.5rem]">{e.titre}</h3>
            <p className="mt-3 text-ink-soft">{e.texte}</p>
            {s && <><p className="mt-3 text-ink-soft">{s.principe}</p><p className="mt-4"><span className="block font-medium">Pour quelles peaux</span><span className="text-ink-soft">{s.pour}</span></p><Price s={s} className="mt-4 justify-center" /></>}
            <BookLink ids={[s?.id ?? soin]} onClick={() => ref.current?.close()} className="btn mt-7 w-full">Réserver ce soin</BookLink>
          </div>
        )}
      </dialog>
    </>
  );
}
