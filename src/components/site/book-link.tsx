"use client";
import Link from "next/link";
import { useSoins } from "./soins-provider";

/** « Prendre rendez-vous » : ouvre l'agenda en pop-up, sans quitter la page. */
export function BookLink({ ids = [], children, onClick, ...p }: { ids?: string[]; children: React.ReactNode } & Omit<React.ComponentProps<typeof Link>, "href">) {
  const { reserve } = useSoins();
  return <Link {...p} href={`/rendez-vous${ids.length ? `?soins=${ids.join(",")}` : ""}`} aria-haspopup="dialog" onClick={(e) => { onClick?.(e); if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); reserve(ids); }}>{children}</Link>;
}
