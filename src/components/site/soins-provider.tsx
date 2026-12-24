"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { saveLists } from "@/app/(site)/mon-espace/actions";
import { bascule, inscrire } from "@/content/soins";
import { chf } from "@/lib/dates";
import type { SoinPublic } from "@/lib/settings";
import { BookLink } from "./book-link";
import { BookingDialog } from "./booking";
import { readAgenda } from "./slot-picker";
import { Bag, Close, Heart } from "./icons";
import { Photo } from "./photo";
import { Price } from "./price";
import { Steps } from "./steps";

export const MAX_CART = 5;
type Lists = { wishlist: string[]; cart: string[] };
type Ctx = Lists & { soins: SoinPublic[]; ready: boolean; open: (id: string) => void; opened: boolean; wish: (id: string) => void; basket: (id: string) => void; clear: () => void; sync: () => void; forget: () => void; reserve: (ids: string[]) => void; booked: (ids: string[]) => void };
const C = createContext<Ctx | null>(null);
export const useSoins = () => useContext(C)!;
const KEY = "sg-listes";
/** Sans connexion, rien ne reste sur l'appareil plus d'une heure après la dernière activité. */
const HEURE = 3600_000;
const logged = () => /(?:^|; )sg_in=1/.test(document.cookie);

/** Wishlist et panier : gardés sur l'appareil, et dans le compte quand la cliente est connectée. */
export function SoinsProvider({ soins, autres, children }: { soins: SoinPublic[]; autres: { id: string; nom: string }[]; children: React.ReactNode }) {
  inscrire(autres); inscrire(soins);
  const [lists, setLists] = useState<Lists>({ wishlist: [], cart: [] });
  const [ready, setReady] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [booking, setBooking] = useState<string[] | null>(null);
  const now = useRef(lists);
  const path = usePathname();

  const put = useCallback((l: Lists) => { now.current = l; setLists(l); try { localStorage.setItem(KEY, JSON.stringify({ ...l, at: Date.now() })); } catch {} }, []);
  const clean = useCallback((l: Partial<Lists> | null): Lists => {
    const ok = (a: unknown) => (Array.isArray(a) ? [...new Set(a)].filter((x) => soins.some((s) => s.id === x && !s.zones)) : []) as string[];
    return { wishlist: ok(l?.wishlist), cart: ok(l?.cart).slice(0, MAX_CART) };
  }, [soins]);

  const read = useCallback(async () => {
    let l = clean(null);
    try { const x = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (x && (logged() || Date.now() - Number(x.at ?? 0) < HEURE)) l = clean(x); } catch {}
    put(l);
    if (logged()) { const r = await fetch("/api/listes", { cache: "no-store" }).then((x) => x.json()).catch(() => null); if (r?.wishlist) put(clean(r)); else if (r?.inconnue) { document.cookie = "sg_in=; Max-Age=0; path=/"; put(clean(null)); } }
    setReady(true);
  }, [clean, put]);
  useEffect(() => {
    void read();
    const back = () => document.visibilityState === "visible" && void read();
    document.addEventListener("visibilitychange", back);
    // Page laissée ouverte : chaque geste repousse l'heure, puis tout s'efface.
    let vu = Date.now();
    const geste = () => { const t = Date.now(); if (t - vu < 20_000) return; const tard = t - vu > HEURE; vu = t; put(tard && !logged() ? { wishlist: [], cart: [] } : now.current); };
    const signes = ["pointerdown", "keydown", "scroll"] as const;
    signes.forEach((e) => addEventListener(e, geste, { passive: true }));
    const garde = setInterval(() => { if (Date.now() - vu > HEURE) { vu = Date.now(); if (!logged()) put({ wishlist: [], cart: [] }); } }, 30_000);
    return () => { document.removeEventListener("visibilitychange", back); signes.forEach((e) => removeEventListener(e, geste)); clearInterval(garde); };
  }, [read, put]);
  useEffect(() => { setId(null); setBooking(null); }, [path]);

  const change = (l: Lists) => { put(l); if (logged()) void saveLists(l).catch(() => {}); };
  const flip = (a: string[], x: string) => bascule(a, x, soins);
  // Un soin par zones : on ouvre sa fiche pour choisir la zone.
  const zones = (x: string) => soins.some((y) => y.id === x && y.zones);
  const wish = (x: string) => zones(x) ? setId(x) : change({ ...now.current, wishlist: flip(now.current.wishlist, x) });
  const basket = (x: string) => { if (now.current.cart.includes(x) || now.current.cart.length < MAX_CART) change({ ...now.current, cart: flip(now.current.cart, x) }); };
  const clear = () => change({ ...now.current, cart: [] });
  useEffect(() => { const t = setTimeout(() => void readAgenda().catch(() => {}), 1200); return () => clearTimeout(t); }, []);
  const reserve = (ids: string[]) => { if (ids.length === 1 && zones(ids[0])) return setId(ids[0]); setId(null); setBooking(ids); };
  const booked = (ids: string[]) => change({ wishlist: now.current.wishlist.filter((x) => !ids.includes(x)), cart: now.current.cart.filter((x) => !ids.includes(x)) });
  const forget = () => put({ wishlist: [], cart: [] });
  const s = soins.find((x) => x.id === id);

  return (
    <C.Provider value={{ ...lists, soins, ready, open: setId, opened: Boolean(s || booking), wish, basket, clear, sync: read, forget, reserve, booked }}>
      {children}
      {s && <Fiche key={s.id} s={s} close={() => setId(null)} />}
      {booking && <BookingDialog ids={booking} close={() => setBooking(null)} />}
      {ready && lists.cart.length > 0 && !/^\/(mon-espace|rendez-vous)/.test(path) && (
        <Link href="/mon-espace?vue=panier" className="no-print fixed bottom-[1.375rem] left-[1.125rem] z-30 flex h-[3.625rem] items-center gap-3 rounded-full bg-bg pl-5 pr-6 text-[0.8125rem] font-medium" style={{ boxShadow: "0 14px 34px rgba(69,34,15,.2)" }}>
          <Bag />{lists.cart.length} soin{lists.cart.length > 1 ? "s" : ""}
        </Link>
      )}
    </C.Provider>
  );
}

function Fiche({ s, close }: { s: SoinPublic; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { soins, wishlist, cart, wish, basket } = useSoins();
  const [zone, setZone] = useState("");
  const id = s.zones ? zone : s.id, zones = s.zones?.map((z) => soins.find((x) => x.id === z)).filter((z) => z != null);
  const loved = wishlist.includes(id), inCart = cart.includes(id), full = cart.length >= MAX_CART && !inCart;
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; d?.close(); };
  }, []);
  return (
    <dialog ref={ref} onClose={(e) => e.target === ref.current && close()} onClick={(e) => e.target === ref.current && close()} aria-labelledby="fiche-titre" className="fiche m-auto max-h-[88dvh] w-[min(46rem,calc(100vw-2.25rem))] overflow-hidden rounded-[2rem] bg-bg p-0 text-left text-ink">
      <button type="button" onClick={close} aria-label="Fermer" autoFocus className="croix absolute right-3 top-3 z-10"><Close /></button>
      <div className="grid max-h-[88dvh] overflow-y-auto overscroll-contain sm:grid-cols-[17rem_1fr]">
        <Photo src={s.image} pos={s.pos} sizes="(min-width: 640px) 19rem, 100vw" className="aspect-[16/10] w-full sm:sticky sm:top-0 sm:aspect-auto sm:h-full sm:max-h-[88dvh]" />
        <div className="p-6 sm:p-9">
          <h2 id="fiche-titre" className="t2 sm:pr-10">{s.nom}</h2>
          <p className="mt-3 text-ink-soft">{s.texte}</p>
          <Price s={s} plus className="mt-3" />
          {zones && (
            <fieldset className="mt-5"><legend className="font-medium">Choisissez la zone</legend>
              <div className="mt-3 grid gap-2.5">{zones.map((z) => <button key={z.id} type="button" aria-pressed={zone === z.id} onClick={() => setZone(z.id)} className="pick h-12 !flex !justify-between px-5"><span>{z.zone}</span><span>{z.price != null && chf(Number(z.promo ?? z.price))}</span></button>)}</div>
              <p className="small mt-3">Autres zones du corps : <Link href="/contact" className="link">sur devis</Link>.</p>
            </fieldset>
          )}
          {s.etapes.length > 0 && <div className="mt-5"><Steps etapes={s.etapes} soin={s.id} /></div>}
          <dl className="mt-6 border-t border-line ">
            {[[s.cheveux ? "Pour qui" : "Pour quelles peaux", s.pour], ["Précautions", s.deconseille]].filter(([, d]) => d).map(([t, d]) => <div key={t} className="border-b border-line py-3.5"><dt className="font-medium">{t}</dt><dd className="mt-0.5 text-ink-soft">{d}</dd></div>)}
          </dl>
          <Link href={`/soins/${s.id}`} className="link mt-5 block w-fit text-[0.8125rem] text-muted">Tout savoir sur ce soin</Link>
          <div className="sticky bottom-0 -mx-6 -mb-6 mt-5 grid grid-cols-2 gap-3 bg-bg/95 px-6 pb-6 pt-4 backdrop-blur-sm sm:-mx-9 sm:-mb-9 sm:px-9 sm:pb-8">
            {id ? <BookLink ids={[id]} className="btn btn-primary col-span-2">Prendre rendez-vous</BookLink> : <button type="button" disabled className="btn btn-primary col-span-2">Choisissez une zone</button>}
            <button type="button" className="btn !px-2" aria-pressed={loved} disabled={!id} onClick={() => wish(id)}><span className={loved ? "text-cocoa" : ""}><Heart on={loved} /></span>{loved ? "Dans ma wishlist" : "Ma wishlist"}</button>
            <button type="button" className="btn !px-2" aria-pressed={inCart} disabled={full || !id} onClick={() => basket(id)}><Bag />{inCart ? "Dans le panier" : full ? "Panier complet" : "Panier"}</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

/** Lien vers un soin : ouvre la fiche au centre, ou la page complète dans un nouvel onglet. */
export function SoinLink({ id, children, ...p }: { id: string; children: React.ReactNode } & Omit<React.ComponentProps<typeof Link>, "href">) {
  const { open } = useSoins();
  return <Link {...p} href={`/soins/${id}`} aria-haspopup="dialog" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return; e.preventDefault(); open(id); }}>{children}</Link>;
}
export function WishButton({ id, className = "" }: { id: string; className?: string }) {
  const { wishlist, wish, soins } = useSoins();
  const on = wishlist.includes(id) || Boolean(soins.find((s) => s.id === id)?.zones?.some((z) => wishlist.includes(z)));
  return <button type="button" aria-pressed={on} aria-label={`${soins.find((s) => s.id === id)?.nom} dans ma wishlist`} onClick={() => wish(id)} className={`grid size-11 place-items-center rounded-full bg-bg/90 backdrop-blur-sm ${on ? "text-cocoa" : ""} ${className}`}><Heart on={on} /></button>;
}
