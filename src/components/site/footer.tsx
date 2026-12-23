import Link from "next/link";
import { address, instagram, publicData, tel, whatsapp } from "@/lib/settings";

const A = "block py-1.5 text-ink-soft hover:text-ink";

export async function Footer() {
  const { settings: s } = await publicData();
  return (
    <footer className="border-t border-line pb-28 pt-14 lg:pb-12 lg:pt-20">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-lg:col-span-2 max-lg:text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Skin Glow Geneva" width={353} height={119} className="h-auto w-36 max-lg:mx-auto" />
          <p className="small mt-4">Soins du visage, sur rendez-vous.<br />{address(s)}</p>
        </div>
        <nav aria-label="Le site">
          <h2 className="mb-2 font-medium">Le site</h2>
          <Link className={A} href="/soins">Les soins</Link>
          <Link className={A} href="/skin-scanner">Skin Scanner</Link>
          <Link className={A} href="/rendez-vous">Rendez-vous</Link>
          <Link className={A} href="/mon-espace">Mon espace</Link>
        </nav>
        <nav aria-label="Contact">
          <h2 className="mb-2 font-medium">Contact</h2>
          <a className={A} href={tel(s)}>{s.phone}</a>
          <a className={A} href={whatsapp(s)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a className={A} href={instagram(s)} target="_blank" rel="noopener noreferrer">Instagram</a>
          <Link className={A} href="/contact">Venir au cabinet</Link>
        </nav>
        <nav aria-label="Informations légales" className="max-lg:col-span-2 max-lg:text-center">
          <h2 className="mb-2 font-medium">Informations</h2>
          <Link className={A} href="/cgv">Conditions générales de vente</Link>
          <Link className={A} href="/cgu">Conditions d’utilisation</Link>
          <Link className={A} href="/confidentialite">Confidentialité</Link>
          <Link className={A} href="/mentions-legales">Mentions légales</Link>
        </nav>
      </div>
      <p className="wrap small mt-10 max-lg:text-center">© {new Date().getFullYear()} Skin Glow Geneva</p>
    </footer>
  );
}
