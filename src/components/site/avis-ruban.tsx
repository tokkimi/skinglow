"use client";
import { useEffect, useRef, type ReactNode } from "react";

const VITESSE = 26; // pixels par seconde

/** Les avis défilent seuls et sans fin. Le doigt, la souris ou le clavier les arrêtent, puis ils repartent. */
export function AvisRuban({ cartes }: { cartes: { id: string; carte: ReactNode }[] }) {
  const ref = useRef<HTMLUListElement>(null), pause = useRef(false), attente = useRef(0);
  useEffect(() => {
    const el = ref.current!, calme = matchMedia("(prefers-reduced-motion: reduce)"), li = [...el.children] as HTMLElement[];
    let W = 0, pos = 0, avant = 0, raf = 0, vu = false;
    const mesure = () => { W = li[li.length / 3].offsetLeft - li[0].offsetLeft; if (el.scrollLeft < 2) el.scrollLeft = W; pos = el.scrollLeft; };
    const image = (t: number) => {
      raf = vu ? requestAnimationFrame(image) : 0;
      const dt = Math.min(50, t - avant); avant = t;
      if (Math.abs(el.scrollLeft - pos) > 1.5) pos = el.scrollLeft;
      if (calme.matches || pause.current || t < attente.current) return;
      // Sur un très grand écran, la fin du ruban arrive avant deux tours complets.
      if (pos >= Math.min(2 * W, el.scrollWidth - el.clientWidth - 2)) pos -= W; else if (pos < W * 0.5) pos += W;
      el.scrollLeft = pos += (VITESSE * dt) / 1000;
    };
    const io = new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu && !raf) { avant = performance.now(); raf = requestAnimationFrame(image); } });
    const ro = new ResizeObserver(mesure);
    const stop = () => { attente.current = performance.now() + 2500; };
    mesure(); io.observe(el); ro.observe(el);
    const ev = ["touchstart", "touchmove", "touchend", "wheel"] as const;
    ev.forEach((n) => el.addEventListener(n, stop, { passive: true }));
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); ev.forEach((n) => el.removeEventListener(n, stop)); };
  }, []);
  return (
    <ul ref={ref} className="zones mt-5 flex overflow-x-auto pb-9 pt-4" tabIndex={0} aria-label="Avis de clientes"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") pause.current = true; }} onPointerLeave={() => { pause.current = false; }}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) pause.current = true; }} onBlur={() => { pause.current = false; }}>
      {[0, 1, 2].flatMap((k) => cartes.map((c) => <li key={`${k}-${c.id}`} aria-hidden={k !== 1 || undefined} className="up mr-5 flex w-[16.5rem] shrink-0 flex-col p-6">{c.carte}</li>))}
    </ul>
  );
}
