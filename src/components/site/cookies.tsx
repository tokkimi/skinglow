"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

/** Choix sur les cookies tiers (lecteur Instagram). Les cookies de connexion, nécessaires, n'en dépendent pas. */
export type Choix = "oui" | "non" | null;
const CLE = "sg-cookies", SIGNAL = "sg-cookies", ROUVRIR = "sg-cookies-ouvrir";
const lire = (): Choix => { try { const v = localStorage.getItem(CLE); return v === "oui" || v === "non" ? v : null; } catch { return null; } };

export function useCookies(): Choix {
  const [c, setC] = useState<Choix>(null);
  useEffect(() => { const f = () => setC(lire()); f(); addEventListener(SIGNAL, f); return () => removeEventListener(SIGNAL, f); }, []);
  return c;
}

export function Cookies() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // Laisse l'écran d'ouverture se terminer.
    const t = lire() ? 0 : window.setTimeout(() => setOpen(true), 3200), show = () => setOpen(true);
    addEventListener(ROUVRIR, show);
    return () => { clearTimeout(t); removeEventListener(ROUVRIR, show); };
  }, []);
  if (!open) return null;
  const choisir = (v: "oui" | "non") => { try { localStorage.setItem(CLE, v); } catch {} setOpen(false); dispatchEvent(new Event(SIGNAL)); };
  return (
    <section role="region" aria-label="Cookies" className="cookies no-print fixed inset-x-4 bottom-4 z-[45] rounded-[1.5rem] bg-bg p-5 text-center sm:inset-x-auto sm:left-5 sm:w-[21rem]" style={{ boxShadow: "var(--up)", marginBottom: "env(safe-area-inset-bottom)" }}>
      <p className="text-[0.875rem] leading-relaxed text-ink-soft">Le site n’utilise que les cookies utiles à son fonctionnement. Les vidéos Instagram peuvent en déposer d’autres, avec votre accord. <Link href="/confidentialite" className="underline underline-offset-4">En savoir plus</Link></p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => choisir("non")} className="btn btn-sm w-full">Refuser</button>
        <button type="button" onClick={() => choisir("oui")} className="btn btn-sm w-full">Accepter</button>
      </div>
    </section>
  );
}

export function CookiesLink() {
  return <button type="button" onClick={() => dispatchEvent(new Event(ROUVRIR))} className="py-1 text-[0.75rem] text-muted hover:text-ink">Cookies</button>;
}
