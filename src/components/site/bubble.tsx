"use client";
import { BookLink } from "./book-link";
import { Calendar, Instagram, Phone, Whatsapp } from "./icons";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type P = { x: number; y: number };
const SIZE = 80, EDGE = 18;

/** Bulle de contact : on la touche pour l'ouvrir, on la glisse pour la déplacer. */
export function Bubble({ phone, tel, whatsapp, instagram }: { phone: string; tel: string; whatsapp: string; instagram: string }) {
  const [pos, setPos] = useState<P | null>(null);
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState(false);
  const from = useRef<{ px: number; py: number; x: number; y: number; moved: boolean } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const path = usePathname();

  const clamp = (p: P): P => ({ x: Math.min(Math.max(p.x, EDGE), innerWidth - SIZE - EDGE), y: Math.min(Math.max(p.y, 92), innerHeight - SIZE - EDGE) });
  const settle = (p: P) => clamp({ x: p.x + SIZE / 2 > document.documentElement.clientWidth / 2 ? document.documentElement.clientWidth - SIZE - EDGE : EDGE, y: p.y });

  useEffect(() => {
    const home = () => { setPos((p) => settle(p ?? { x: innerWidth, y: innerHeight })); };
    home();
    addEventListener("resize", home);
    return () => removeEventListener("resize", home);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", away); addEventListener("pointerdown", away);
    return () => { removeEventListener("keydown", away); removeEventListener("pointerdown", away); };
  }, [open]);

  if (!pos) return null;
  const low = pos.y > innerHeight / 2;
  const item = "bulle-icone grid size-12 place-items-center rounded-full bg-bg text-ink shadow-[var(--up-sm)] hover:text-cocoa";
  return (
    <div ref={root} className="no-print fixed left-0 top-0 z-40" style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transition: drag ? "none" : "transform .45s var(--ease)" }}>
      {open && (
        <div id="bulle" className={`absolute flex w-full flex-col items-center gap-3 ${low ? "bottom-full pb-4" : "top-full pt-4"}`}>
          <a className={item} href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram /></a>
          <a className={item} href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Whatsapp /></a>
          <a className={item} href={tel} aria-label={`Appeler le ${phone}`}><Phone /></a>
          <BookLink className={item} aria-label="Prendre rendez-vous" onClick={() => setOpen(false)}><Calendar /></BookLink>
        </div>
      )}
      <button
        type="button" aria-expanded={open} aria-controls="bulle" aria-label={open ? "Fermer" : "Nous contacter. Flèches du clavier pour déplacer la bulle."}
        className={`relative grid touch-none place-items-center rounded-full bg-bg text-cocoa select-none ${drag ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ width: SIZE, height: SIZE, boxShadow: "var(--up)" }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { px: e.clientX, py: e.clientY, ...pos, moved: false }; }}
        onPointerMove={(e) => {
          const f = from.current; if (!f) return;
          const dx = e.clientX - f.px, dy = e.clientY - f.py;
          if (!f.moved && Math.hypot(dx, dy) < 7) return;
          f.moved = true; setDrag(true); setOpen(false); setPos(clamp({ x: f.x + dx, y: f.y + dy }));
        }}
        onPointerUp={() => { if (from.current?.moved) setPos((p) => p && settle(p)); setDrag(false); }}
        onPointerCancel={() => { from.current = null; setDrag(false); }}
        onClick={() => { const moved = from.current?.moved; from.current = null; if (!moved) setOpen(!open); }}
        onKeyDown={(e) => {
          const d = { ArrowUp: [0, -40], ArrowDown: [0, 40], ArrowLeft: [-9999, 0], ArrowRight: [9999, 0] }[e.key];
          if (d) { e.preventDefault(); setPos(clamp({ x: pos.x + d[0], y: pos.y + d[1] })); }
        }}
      >
        <span className="pointer-events-none absolute inset-[5px] rounded-full border border-cocoa/25" aria-hidden="true" />
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src="/logo-nom.svg" alt="" width={353} height={77} draggable={false} className="pointer-events-none mt-1 h-auto w-[3.35rem]" />
        )}
      </button>
    </div>
  );
}
