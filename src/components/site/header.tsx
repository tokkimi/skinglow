"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Instagram, Person, Phone, Whatsapp } from "./icons";
import { useSoins } from "./soins-provider";

const LINKS = [
  { href: "/soins", label: "Les soins" },
  { href: "/cures", label: "Les cures" },
  { href: "/skin-scanner", label: "Skin Scanner" },
  { href: "/contact", label: "Contact" },
];
const ICON = "relative grid h-11 w-[1.95rem] shrink-0 place-items-center text-ink transition-colors hover:text-cocoa min-[380px]:w-[2.1rem] lg:w-10";

export function Header({ phone, tel, whatsapp, instagram }: { phone: string; tel: string; whatsapp: string; instagram: string }) {
  const path = usePathname();
  const { wishlist, ready } = useSoins();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  // Le logo et « Accueil » mènent toujours tout en haut de l'accueil, d'où que l'on vienne.
  const haut = useRef(false);
  const accueil = () => { setOpen(false); if (path === "/") scrollTo({ top: 0, behavior: "smooth" }); else haut.current = true; };
  useEffect(() => {
    if (path !== "/" || !haut.current) return;
    haut.current = false;
    const top = () => scrollTo({ top: 0, behavior: "instant" });
    top();
    const a = requestAnimationFrame(top), b = setTimeout(top, 120);
    return () => { cancelAnimationFrame(a); clearTimeout(b); };
  }, [path]);
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); document.documentElement.style.overflow = ""; };
  }, [open]);
  // Sur téléphone, l'en-tête se pose sur la vidéo de l'accueil, puis reprend son fond dès qu'on descend.
  const [top, setTop] = useState(true);
  useEffect(() => { const f = () => setTop(scrollY < 24); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const over = path === "/" && top && !open;
  // La fiche d'une cure appartient à l'onglet « Les cures ».
  const ici = path.startsWith("/soins/cure-") ? "/cures" : path;
  const current = (href: string) => (ici.startsWith(href) ? ("page" as const) : undefined);
  const social = (
    <>
      <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={ICON}><Instagram /></a>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Écrire sur WhatsApp" className={ICON}><Whatsapp /></a>
    </>
  );
  return (
    <>
      <header className={`sticky top-0 z-50 transition-[background-color] duration-300 ${over ? "bg-bg/92 backdrop-blur-md max-lg:bg-transparent max-lg:backdrop-blur-none" : "bg-bg/92 backdrop-blur-md"}`}>
        <div className="mx-auto grid h-[5.25rem] w-full max-w-[96rem] grid-cols-[1fr_auto_1fr] items-center gap-1 px-3 lg:h-[6rem] lg:px-8">
          <div className="flex items-center">
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu" className={`${ICON} lg:hidden`}>
              <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
              <span aria-hidden="true" className="relative block h-2.5 w-[1.15rem]">
                <span className={`absolute inset-x-0 h-[1.4px] bg-ink transition-transform duration-300 ${open ? "top-1 rotate-45" : "top-0"}`} />
                <span className={`absolute inset-x-0 h-[1.4px] bg-ink transition-transform duration-300 ${open ? "top-1 -rotate-45" : "top-2"}`} />
              </span>
            </button>
            <div className="flex lg:hidden">{social}</div>
            <nav aria-label="Principal" className="hidden gap-8 lg:flex">
              {LINKS.map((l) => <Link key={l.href} href={l.href} aria-current={current(l.href)} className="border-b border-transparent py-1 hover:border-line-strong aria-[current=page]:border-ink">{l.label}</Link>)}
            </nav>
          </div>
          <Link href="/" onClick={accueil} aria-label="Skin Glow Geneva, accueil">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-petit.svg" alt="Skin Glow Geneva" width={1250} height={840} className="h-[4.1rem] w-auto lg:h-[4.9rem]" />
          </Link>
          <div className="flex items-center justify-end">
            <div className="hidden lg:flex">{social}</div>
            <a href={tel} aria-label={`Appeler le ${phone}`} className={ICON}><Phone /></a>
            <Link href="/mon-espace?vue=wishlist" aria-label={`Ma wishlist${ready && wishlist.length ? `, ${wishlist.length}` : ""}`} className={ICON}>
              <Heart on={ready && wishlist.length > 0} />
            </Link>
            <Link href="/mon-espace" aria-label="Mon espace" className={ICON}><Person /></Link>
          </div>
        </div>
      </header>
      <div id="menu" inert={!open} className={`fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-bg px-6 pb-10 pt-28 transition-[opacity,visibility] duration-300 lg:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}>
        <nav aria-label="Menu" className="grid gap-3.5">
          {[{ href: "/", label: "Accueil" }, ...LINKS, { href: "/rendez-vous", label: "Rendez-vous" }, { href: "/mon-espace", label: "Mon espace" }].map((l) => (
            <Link key={l.href} href={l.href} onClick={l.href === "/" ? accueil : () => setOpen(false)} aria-current={(l.href === "/" ? path === "/" : ici.startsWith(l.href)) ? "page" : undefined} className="pick t3 h-14 !justify-start px-6">{l.label}</Link>
          ))}
        </nav>
        <p className="small mt-8">Cabinet privé à Chêne-Bourg, Genève</p>
      </div>
    </>
  );
}
