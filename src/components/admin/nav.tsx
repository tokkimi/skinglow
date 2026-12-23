"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [["/admin", "Tableau de bord"], ["/admin/rendez-vous", "Rendez-vous"], ["/admin/clientes", "Clientes"], ["/admin/comptabilite", "Comptabilité"], ["/admin/soins", "Soins"], ["/admin/reglages", "Réglages"]] as const;

/** Six cases strictement identiques : l'onglet actif s'enfonce sans changer de taille. */
export function AdminNav({ waiting }: { waiting: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Administration" className="no-print grid grid-cols-3 gap-3 lg:grid-cols-6 lg:gap-4">
      {TABS.map(([href, label]) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className="pick relative h-14 px-1 text-[0.8125rem] font-medium sm:text-[0.8125rem]">
            {label}
            {href.endsWith("rendez-vous") && waiting > 0 && <span className="absolute -right-1 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-cocoa px-1.5 text-xs text-white"><span aria-hidden="true">{waiting}</span><span className="sr-only">{waiting} rendez-vous nouveaux ou à confirmer</span></span>}
          </Link>
        );
      })}
    </nav>
  );
}
