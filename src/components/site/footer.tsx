import Link from "next/link";
import { CookiesLink } from "./cookies";
import { address, publicData } from "@/lib/settings";

const LEGAL = [["/cgv", "Conditions générales"], ["/cgu", "Conditions d’utilisation"], ["/confidentialite", "Confidentialité"], ["/mentions-legales", "Mentions légales"]] as const;

export async function Footer() {
  const { settings: s } = await publicData();
  return (
    <footer className="wrap pb-28 pt-12 text-center lg:pb-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="Skin Glow Geneva" width={1246} height={836} loading="lazy" className="mx-auto h-auto w-40" />
      <p className="small mt-3">{address(s)}</p>
      <nav aria-label="Informations légales" className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1">
        {LEGAL.map(([h, l]) => <Link key={h} href={h} className="py-1 text-[0.75rem] text-muted hover:text-ink">{l}</Link>)}
        <CookiesLink />
      </nav>
    </footer>
  );
}
