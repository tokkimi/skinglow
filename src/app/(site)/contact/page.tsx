import { BookLink } from "@/components/site/book-link";
import type { Metadata } from "next";
import { Photo } from "@/components/site/photo";
import { CabinetMap } from "@/components/site/cabinet-map";
import { address, instagram, publicData, tel, whatsapp } from "@/lib/settings";
import { hasHours } from "@/lib/slots";

export const revalidate = 600;
export const metadata: Metadata = { title: "Contact et accès à Chêne-Bourg", description: "Skin Glow Geneva, cabinet privé de soins du visage à Chêne-Bourg, près de Genève. Adresse, horaires, téléphone, WhatsApp et plan d’accès.", alternates: { canonical: "/contact" } };
const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export default async function Contact() {
  const { settings: s } = await publicData();
  const row = "flex min-h-16 items-center justify-between gap-6 border-b border-line py-3 hover:text-cocoa";
  return (
    <section className="wrap grid gap-12 pb-24 pt-12 lg:grid-cols-2 lg:gap-20 lg:pt-20">
      <div>
        <h1 className="t1">Venir au cabinet</h1>
        <address className="lead mt-5 not-italic">Skin Glow Geneva<br />{s.street && <>{s.street}<br /></>}{s.zip} {s.city}</address>
        {!s.street && <p className="small mt-3">L’adresse exacte vous est donnée à la confirmation du rendez-vous.</p>}
        <div className="mt-9 border-t border-line">
          <a className={row} href={tel(s)}><span className="font-medium">Téléphone</span><span className="tabular-nums">{s.phone}</span></a>
          <a className={row} href={whatsapp(s, "Bonjour, ")} target="_blank" rel="noopener noreferrer"><span className="font-medium">WhatsApp</span><span>Écrire un message</span></a>
          <a className={row} href={instagram(s)} target="_blank" rel="noopener noreferrer"><span className="font-medium">Instagram</span><span>@{s.instagram}</span></a>
          {s.email && <a className={row} href={`mailto:${s.email}`}><span className="font-medium">E-mail</span><span className="truncate">{s.email}</span></a>}
        </div>
        {hasHours(s.hours) ? (
          <div className="mt-10"><h2 className="t3">Horaires</h2>
            <dl className="mt-3">{DAYS.map((d, i) => <div key={d} className="flex justify-between border-b border-line py-2.5"><dt>{d}</dt><dd className="tabular-nums text-ink-soft">{s.hours[i] ? `${s.hours[i]!.from} à ${s.hours[i]!.to}` : "Fermé"}</dd></div>)}</dl>
          </div>
        ) : <p className="mt-8 text-ink-soft">Le cabinet reçoit uniquement sur rendez-vous.</p>}
        <BookLink className="btn btn-primary mt-9 max-sm:w-full">Prendre rendez-vous</BookLink>
      </div>
      <div className="grid gap-7 self-start lg:sticky lg:top-28">
        <div className="up p-3"><Photo src="/photos/cabinet.jpg" pos="50% 60%" alt="La cabine de soin de Skin Glow, à Chêne-Bourg" sizes="(min-width: 1024px) 36rem, 94vw" className="aspect-[5/4.6] w-full rounded-[1.35rem]" /></div>
        <div className="up p-3">
        <CabinetMap lat={s.lat} lng={s.lng} exact={Boolean(s.street)} />
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${address(s)}, Suisse`)}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm mt-3 w-full">Ouvrir l’itinéraire</a>
        </div>
      </div>
    </section>
  );
}
