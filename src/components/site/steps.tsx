"use client";
import { useEffect, useRef, useState } from "react";
import { Close } from "./icons";

type Etape = { titre: string; texte: string };

/** Les étapes d'un soin sur une ligne. Chaque point rebondit de temps en temps et ouvre son explication. */
export function Steps({ etapes, light }: { etapes: Etape[]; light?: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const e = at == null ? null : etapes[at];
  useEffect(() => { if (at != null) ref.current?.showModal(); }, [at]);
  return (
    <>
      <ol className="grid w-full max-w-[30rem]" style={{ gridTemplateColumns: `repeat(${etapes.length}, minmax(0, 1fr))` }}>
        {etapes.map((x, i) => (
          <li key={x.titre} className="relative">
            {i > 0 && <span aria-hidden="true" className={`absolute right-1/2 top-[1.375rem] h-px w-full ${light ? "bg-white/45" : "bg-line-strong"}`} />}
            <button type="button" aria-haspopup="dialog" onClick={() => setAt(i)} className="relative z-[1] flex w-full flex-col items-center px-1 text-center">
              <span className="grid size-11 place-items-center"><span className={`dot ${light ? "dot-light" : ""}`} style={{ animationDelay: `${i * 0.32}s` }} /></span>
              <span className="text-[0.8125rem] leading-snug">{x.titre}</span>
            </button>
          </li>
        ))}
      </ol>
      <dialog ref={ref} onClose={(ev) => { ev.stopPropagation(); setAt(null); }} onClick={(ev) => ev.target === ref.current && ref.current?.close()} aria-labelledby="etape" className="fiche m-auto w-[min(22rem,calc(100vw-3rem))] rounded-[1.6rem] bg-bg p-0 text-center text-ink">
        {e && (
          <div className="relative p-8">
            <button type="button" aria-label="Fermer" onClick={() => ref.current?.close()} className="absolute right-3 top-3 grid size-11 place-items-center"><Close /></button>
            <h3 id="etape" className="t3 mt-3 !text-[1.375rem]">{e.titre}</h3>
            <p className="mt-3 text-ink-soft">{e.texte}</p>
            {etapes.length > 1 && (
              <div className="mt-6 flex justify-center gap-1">
                {etapes.map((x, i) => <button key={x.titre} type="button" aria-label={x.titre} aria-current={i === at ? "step" : undefined} onClick={() => setAt(i)} className="grid size-9 place-items-center"><span className={`block size-2 rounded-full ${i === at ? "bg-cocoa" : "bg-line-strong"}`} /></button>)}
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
