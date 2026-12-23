"use client";
import { useEffect, useRef } from "react";

/**
 * Fond vidéo de l'accueil, en boucle, sans son ni commande.
 * hero-*.mp4 : le vrai cabinet et les gestes. Entre deux, de vrais plans de Genève, de serviettes et de bougie (Pexels, licence libre).
 * Une image fixe s'affiche d'abord : en économie d'énergie ou sur un réseau lent, on garde cette image, jamais un bouton de lecture.
 */
const px = (id: number, ...f: string[]) => f.map((x) => `https://videos.pexels.com/video-files/${id}/${id}-${x}.mp4`);
type Clip = { de: number; a: number; src: { ordi: string[]; mobile: string[] }; ext?: "geneve" | "doux" };
const NOUS = { ordi: ["/video/hero-ordi.mp4"], mobile: ["/video/hero-mobile.mp4"] };
const G = ["hd_2048_1080_30fps", "hd_2732_1440_30fps"], S = ["hd_1920_1080_30fps", "uhd_2560_1440_30fps"], B = ["hd_1920_1080_25fps"];
const CLIPS: Clip[] = [
  { de: 0, a: 5.6, src: NOUS },
  { de: 1, a: 6.5, src: { ordi: px(10890148, ...G), mobile: px(10890148, "hd_1366_720_30fps", ...G) }, ext: "geneve" },
  { de: 5, a: 10.4, src: NOUS },
  { de: 0.5, a: 5, src: { ordi: px(12805145, ...S), mobile: px(12805145, "hd_1280_720_30fps", ...S) }, ext: "doux" },
  { de: 9.8, a: 15.1, src: NOUS },
  { de: 1, a: 5.5, src: { ordi: px(7020171, ...B), mobile: px(7020171, "hd_1280_720_25fps", ...B) }, ext: "doux" },
];
const FONDU = 0.9;

export function HeroVideo() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const v = [...box.current!.querySelectorAll("video")];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const wide = matchMedia("(min-width: 64rem)"), mort = new Set<number>();
    let on = 0, clip = 0, suivant = 0, pret = false, vu = true, stop = false;
    const play = (x: HTMLVideoElement) => x.play().catch(() => {});
    const charge = (x: HTMLVideoElement, n: number, ok: () => void) => {
      const c = CLIPS[n], essais = c.src[wide.matches ? "ordi" : "mobile"];
      let k = 0;
      x.preload = "auto";
      x.dataset.plan = c.ext ?? "";
      x.onerror = () => { if (++k < essais.length) x.src = essais[k]; else { mort.add(n); prepare(n); } };
      x.onloadedmetadata = () => { if (c.de) x.currentTime = c.de; };
      x.oncanplay = () => { x.oncanplay = null; ok(); };
      x.src = essais[0]; x.load();
    };
    const prepare = (apres: number) => {
      if (stop || mort.size > 4) return;
      pret = false; suivant = apres;
      do suivant = (suivant + 1) % CLIPS.length; while (mort.has(suivant));
      charge(v[1 - on], suivant, () => { pret = true; });
    };
    const bascule = () => {
      const a = v[on], b = v[1 - on];
      pret = false;
      b.onplaying = () => {
        b.onplaying = null; on = 1 - on; clip = suivant;
        b.style.zIndex = "2"; a.style.zIndex = "1"; b.style.opacity = "1";
        setTimeout(() => { if (stop) return; a.style.opacity = "0"; a.pause(); prepare(clip); }, FONDU * 1000 + 100);
      };
      void play(b);
    };
    const tour = () => { if (pret && vu && v[on].currentTime >= CLIPS[clip].a - FONDU) bascule(); };
    v.forEach((x) => { x.muted = true; x.ontimeupdate = () => { if (x === v[on]) tour(); }; });
    v[0].onplaying = () => { v[0].onplaying = null; v[0].style.opacity = "1"; prepare(0); };
    charge(v[0], 0, () => void play(v[0]));
    const seen = new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu) void play(v[on]); else v.forEach((x) => x.pause()); });
    seen.observe(box.current!);
    return () => { stop = true; seen.disconnect(); v.forEach((x) => { x.onerror = x.oncanplay = x.onplaying = x.ontimeupdate = x.onloadedmetadata = null; x.pause(); }); };
  }, []);
  return (
    <div ref={box} aria-hidden="true" className="decor absolute inset-0 isolate -z-10 overflow-hidden bg-sand">
      <picture>
        <source media="(min-width: 64rem)" srcSet="/video/hero-ordi.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/video/hero-mobile.webp" alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
      </picture>
      {[0, 1].map((n) => <video key={n} muted loop playsInline disablePictureInPicture preload="none" tabIndex={-1} className="hero-plan absolute inset-0 h-full w-full object-cover opacity-0" />)}
      <span className="hero-voile absolute inset-0 z-[3]" />
    </div>
  );
}
