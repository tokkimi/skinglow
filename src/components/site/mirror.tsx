"use client";
import { useEffect, useRef } from "react";

/** Le miroir : la lumière des volumes suit la souris, ou l'avancée de la page sur mobile. */
export function Mirror({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const set = (x: number, y: number) => { const n = Math.max(0.2, Math.hypot(x, y)) / 1.35; el.style.setProperty("--lx", (x / n).toFixed(2)); el.style.setProperty("--ly", (y / n).toFixed(2)); };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const r = el.getBoundingClientRect(); set((e.clientX - r.left - r.width / 2) / r.width, (e.clientY - r.top - r.height / 2) / r.height); };
    const scroll = () => { if (matchMedia("(hover: none)").matches) { const a = -2.36 + scrollY / 420; set(Math.cos(a), Math.sin(a)); } };
    addEventListener("pointermove", move, { passive: true }); addEventListener("scroll", scroll, { passive: true });
    return () => { removeEventListener("pointermove", move); removeEventListener("scroll", scroll); };
  }, []);
  return (
    <div ref={ref} className="mirror">
      <i /><i /><i />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="glass"><img src={src} alt={alt} width={1100} height={1100} fetchPriority="high" /><span className="ray" /></div>
    </div>
  );
}
