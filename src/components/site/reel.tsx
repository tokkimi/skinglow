"use client";
import { useState } from "react";
import { REELS_EXTERNES } from "@/content/reels";
import { useCookies } from "./cookies";
import { Photo } from "./photo";

/** Le lecteur Instagram ne se charge qu'au toucher : la page reste rapide et rien n'est envoyé à Instagram avant. */
export function Reel({ code, image, nom }: { code: string; image: string; nom: string }) {
  const [on, setOn] = useState(false), refus = useCookies() === "non", dehors = refus || REELS_EXTERNES.includes(code);
  return (
    <div className="mx-auto max-w-[25rem]">
      <div className="up p-2.5">
        <div className={`relative overflow-hidden rounded-[1.35rem] bg-sand ${on ? "h-[43rem]" : "aspect-[4/5]"}`}>
          {on ? <iframe src={`https://www.instagram.com/reel/${code}/embed/`} title={`Rituel ${nom} en vidéo`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0 bg-white" /> : (
            <button type="button" onClick={() => (dehors ? open(`https://www.instagram.com/reel/${code}/`, "_blank", "noopener") : setOn(true))} aria-label={`Lire la vidéo du rituel ${nom}`} className="absolute inset-0 grid place-items-center">
              <Photo src={image} pos="50% 35%" sizes="25rem" className="absolute inset-0 h-full w-full" />
              <span className="relative grid size-[4.5rem] place-items-center rounded-full bg-bg text-cocoa shadow-[0_6px_22px_rgba(69,34,15,.3)]"><svg viewBox="0 0 24 24" className="ml-1 size-6" fill="currentColor" aria-hidden="true"><path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.6-7.2a.8.8 0 0 0 0-1.4L8.200 4.100A.8.8 0 0 0 7 4.800z" /></svg></span>
            </button>
          )}
        </div>
      </div>
      <p className="small mt-4 text-center">{dehors ? "La vidéo s’ouvre sur Instagram." : "Vidéo lue depuis Instagram, qui peut alors déposer ses propres cookies."}</p>
    </div>
  );
}
