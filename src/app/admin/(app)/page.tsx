import Link from "next/link";
import { AppointmentRow } from "@/components/admin/appointment-row";
import { SeenButton } from "@/components/admin/seen-button";
import { isNew } from "@/lib/new";
import { Bars } from "@/components/admin/bars";
import { SCAN } from "@/content/skin-scan";
import { addDays, amount, chf, dayOf, fullDay, longDay, shortDay, today } from "@/lib/dates";
import { db, type Client, type Appointment, type Invoice } from "@/lib/db";
import { canMail } from "@/lib/mail";
import { etatWhatsapp } from "@/lib/whatsapp";
import { readSettings, readSoins } from "@/lib/settings";

const PAGES: Record<string, string> = { "/": "Accueil", "/soins": "Les soins", "/cures": "Les cures", "/skin-scanner": "Skin Scanner", "/rendez-vous": "Rendez-vous", "/contact": "Contact", "/cgv": "CGV", "/cgu": "Conditions d’utilisation", "/confidentialite": "Confidentialité", "/mentions-legales": "Mentions légales" };

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const asked = Number((await searchParams).jours);
  const days = [7, 30, 90].includes(asked) ? asked : 30;
  const [st, appts, clients, invoices, settings, soins, wa] = await Promise.all([db.stats(days), db.list<Appointment>("appointments"), db.list<Client>("clients"), db.list<Invoice>("invoices"), readSettings(), readSoins(), etatWhatsapp()]);
  const byId = new Map(clients.map((c) => [c.id, c]));
  const t = today(), month = t.slice(0, 7);
  const waiting = appts.filter((a) => a.status === "demande").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const next = appts.filter((a) => a.status === "confirme" && a.starts_at && dayOf(a.starts_at) >= t).sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!));
  const fresh = appts.filter(isNew).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const tomorrow = next.filter((a) => dayOf(a.starts_at!) === addDays(t, 1) && !a.reminded_at && (!settings.auto_reminders || (a.remind_by === "whatsapp" ? wa.etat !== "pret" : !byId.get(a.client_id)?.email)));
  const income = invoices.filter((i) => i.status === "payee" && i.paid_at?.startsWith(month)).reduce((n, i) => n + Number(i.total), 0);
  const due = invoices.filter((i) => i.status === "a_payer").reduce((n, i) => n + Number(i.total), 0);
  const delta = (now: number, before: number) => (before ? `${now >= before ? "+" : "−"}${Math.abs(Math.round(((now - before) / before) * 100))} % sur la période précédente` : "Pas encore de comparaison");
  const tiles = [
    ["Visiteurs", st.visitors, delta(st.visitors, st.prev.visitors)],
    ["Skin scans réalisés", st.scans, delta(st.scans, st.prev.scans)],
    ["Demandes de rendez-vous", st.bookings, delta(st.bookings, st.prev.bookings)],
    ["Pages vues", st.views, delta(st.views, st.prev.views)],
  ] as const;
  const list = (title: string, items: { label: string; n: number }[] | undefined, name: (l: string) => string) => {
    const top = (items ?? []).slice(0, 6), max = Math.max(1, ...top.map((x) => x.n));
    return (
      <section className="up p-6">
        <h2 className="font-medium">{title}</h2>
        {top.length ? <ul className="mt-4 grid gap-3.5 text-[0.8125rem]">{top.map((x) => <li key={x.label}><div className="flex justify-between gap-4"><span className="truncate">{name(x.label)}</span><span className="tabular-nums">{x.n}</span></div><div className="mt-1.5 h-1.5 rounded-full bg-sand"><div className="h-full rounded-full" style={{ width: `${(x.n / max) * 100}%`, background: "#9c4f22" }} /></div></li>)}</ul> : <p className="small mt-3">Rien sur cette période.</p>}
      </section>
    );
  };
  const props = { clients, soins: soins.filter((s) => !s.zones).map(({ id, nom, duration }) => ({ id, nom, duration })), settings, canMail: canMail() };
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <h1 className="t2">Tableau de bord</h1>
        <div className="grid grid-cols-3 gap-3">{[7, 30, 90].map((n) => <Link key={n} href={`/admin?jours=${n}`} aria-current={n === days ? "page" : undefined} className="pick h-11 w-[5.5rem] text-[0.8125rem]">{n} jours</Link>)}</div>
      </div>
      {fresh.length > 0 && <section className="up mt-8 p-6" role="status"><div className="flex items-center justify-between gap-4"><h2 className="t3">Nouveau</h2><SeenButton ids={fresh.map((a) => a.id)} /></div><ul className="mt-2 lg:grid lg:grid-cols-2 lg:gap-x-12">{fresh.slice(0, 6).map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul></section>}
      <dl className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {tiles.map(([l, v, d]) => <div key={l} className="up flex flex-col p-5 sm:p-6"><dt className="text-[0.8125rem] text-ink-soft">{l}</dt><dd className="t2 mt-2">{amount(v)}</dd><dd className="mt-2 text-[0.8125rem] leading-snug text-muted">{d}</dd></div>)}
      </dl>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="up min-w-0 p-6"><Bars title="Visiteurs par jour" series={["visiteurs"]} data={st.days.map((d) => ({ label: shortDay(d.day), full: fullDay(d.day), values: [d.visitors] }))} /></section>
        <section className="up min-w-0 p-6"><Bars title="Skin scans par jour" series={["scans"]} data={st.days.map((d) => ({ label: shortDay(d.day), full: fullDay(d.day), values: [d.scans] }))} /></section>
      </div>
      {tomorrow.length > 0 && <section className="up mt-6 p-6"><h2 className="t3">Rappels à envoyer pour demain</h2><ul className="mt-3 lg:grid lg:grid-cols-2 lg:gap-x-12">{tomorrow.map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul></section>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="up min-w-0 p-6">
          <h2 className="t3">Demandes à confirmer</h2>
          {waiting.length ? <ul className="mt-3">{waiting.slice(0, 5).map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul> : <p className="mt-3 text-muted">Aucune demande en attente.</p>}
        </section>
        <section className="up min-w-0 p-6">
          <h2 className="t3">Prochains rendez-vous</h2>
          {next.length ? <ul className="mt-3">{next.filter((a) => !tomorrow.includes(a)).slice(0, 5).map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul> : <p className="mt-3 text-muted">Aucun rendez-vous confirmé à venir.</p>}
        </section>
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Link href="/admin/comptabilite" className="up p-6"><p className="text-[0.8125rem] text-ink-soft">Encaissé en {longDay(t).split(" ").pop()}</p><p className="t2 mt-2">{chf(income)}</p></Link>
        <Link href="/admin/comptabilite" className="up p-6"><p className="text-[0.8125rem] text-ink-soft">En attente de paiement</p><p className="t2 mt-2">{chf(due)}</p></Link>
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {list("Pages les plus vues", st.top.pages, (l) => PAGES[l] ?? soins.find((s) => l === `/soins/${s.id}`)?.nom ?? l)}
        {list("D’où viennent les visites", st.top.refs, (l) => ({ "instagram.com": "Instagram", "google.com": "Google", "whatsapp.com": "WhatsApp" })[l] ?? l)}
        {list("Ce que révèlent les scans", st.top.concerns, (l) => SCAN.modules[l as keyof typeof SCAN.modules]?.name ?? l)}
        {list("Appareils", st.top.devices, (l) => l)}
      </div>
    </>
  );
}
