"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/soins", label: "Les soins" },
  { href: "/skin-scanner", label: "Skin Scanner" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); document.documentElement.style.overflow = ""; };
  }, [open]);
  const current = (href: string) => (path.startsWith(href) ? ("page" as const) : undefined);
  return (
    <>
      <header className="sticky top-0 z-50 bg-bg/90 backdrop-blur-md">
        <div className="wrap grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex items-center">
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu" className="pick size-12 !rounded-full lg:hidden">
              <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
              <span aria-hidden="true" className="relative block h-2.5 w-5">
                <span className={`absolute inset-x-0 h-[1.5px] bg-ink transition-transform duration-300 ${open ? "top-1 rotate-45" : "top-0"}`} />
                <span className={`absolute inset-x-0 h-[1.5px] bg-ink transition-transform duration-300 ${open ? "top-1 -rotate-45" : "top-2"}`} />
              </span>
            </button>
            <nav aria-label="Principal" className="hidden gap-9 lg:flex">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} aria-current={current(l.href)} className="border-b border-transparent py-1 hover:border-line-strong aria-[current=page]:border-ink">{l.label}</Link>
              ))}
            </nav>
          </div>
          <Link href="/" aria-label="Skin Glow Geneva, accueil">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Skin Glow Geneva" width={353} height={119} className="h-auto w-[7.75rem] lg:w-[9.25rem]" />
          </Link>
          <div className="flex justify-end">
            <Link href="/rendez-vous" className="btn btn-primary btn-xs lg:!min-h-12 lg:!px-6 lg:!text-base">
              <span className="lg:hidden">Réserver</span><span className="hidden lg:inline">Prendre rendez-vous</span>
            </Link>
          </div>
        </div>
      </header>
      <div id="menu" inert={!open} className={`fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-bg px-6 pb-10 pt-28 transition-[opacity,visibility] duration-300 lg:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}>
        <nav aria-label="Menu" className="grid gap-4">
          {[{ href: "/", label: "Accueil" }, ...LINKS, { href: "/rendez-vous", label: "Rendez-vous" }].map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={(l.href === "/" ? path === "/" : path.startsWith(l.href)) ? "page" : undefined} className="pick t3 h-[4.25rem] !justify-start px-6">{l.label}</Link>
          ))}
        </nav>
        <p className="small mt-8">Cabinet privé à Chêne-Bourg, Genève</p>
      </div>
    </>
  );
}
