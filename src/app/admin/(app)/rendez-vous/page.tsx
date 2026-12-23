import Link from "next/link";
import { AppointmentForm } from "@/components/admin/appointment-form";
import { AppointmentRow } from "@/components/admin/appointment-row";
import { SeenButton } from "@/components/admin/seen-button";
import { isNew } from "@/lib/new";
import { ModalForm } from "@/components/admin/modal-form";
import { addDays, dayOf, longDay, shortDay, timeOf, today, weekday } from "@/lib/dates";
import { db, type Appointment, type Client } from "@/lib/db";
import { googleConnected, pull } from "@/lib/google";
import { canMail } from "@/lib/mail";
import { readSettings, readSoins } from "@/lib/settings";

export default async function Agenda({ searchParams }: PageProps<"/admin/rendez-vous">) {
  const q = String((await searchParams).semaine ?? "");
  const t = today(), ref = /^\d{4}-\d\d-\d\d$/.test(q) ? q : t, monday = addDays(ref, -weekday(ref));
  // Google d'abord : un rendez-vous déplacé là-bas doit apparaître au bon endroit ici.
  const [google, linked] = await Promise.all([pull(addDays(monday, -1), addDays(monday, 8) > addDays(t, 60) ? addDays(monday, 8) : addDays(t, 60)), googleConnected()]);
  const [appts, clients, settings, all] = await Promise.all([db.list<Appointment>("appointments"), db.list<Client>("clients"), readSettings(), readSoins()]);
  const soins = all.map(({ id, nom, duration }) => ({ id, nom, duration }));
  const byId = new Map(clients.map((c) => [c.id, c]));
  const props = { clients, soins, settings, canMail: canMail() };
  const waiting = appts.filter((a) => a.status === "demande").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((day) => ({ day, list: appts.filter((a) => a.starts_at && a.status !== "demande" && dayOf(a.starts_at) === day).sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!)) }));
  const fresh = appts.filter(isNew).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const end = addDays(monday, 6);
  // Tout ce qui est à venir hors de la semaine affichée, pour qu'aucun rendez-vous ne reste caché.
  const later = appts.filter((a) => a.status === "confirme" && a.starts_at && Date.parse(a.starts_at) > new Date().getTime() && !isNew(a) && (dayOf(a.starts_at) < monday || dayOf(a.starts_at) > end)).sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!));
  const total = week.reduce((n, d) => n + d.list.filter((a) => a.status !== "annule").length, 0);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-5"><h1 className="t2">Rendez-vous</h1><ModalForm label="Nouveau rendez-vous" title="Nouveau rendez-vous" primary><AppointmentForm clients={clients} soins={soins} /></ModalForm></div>
      {waiting.length > 0 && <section className="up mt-8 p-6"><h2 className="t3">Demandes à confirmer</h2><ul className="mt-2">{waiting.map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul></section>}
      {fresh.length > 0 && <section className="up mt-8 p-6" role="status"><div className="flex items-center justify-between gap-4"><h2 className="t3">{fresh.length > 1 ? `${fresh.length} nouveaux rendez-vous` : "Nouveau rendez-vous"}</h2><SeenButton ids={fresh.map((a) => a.id)} /></div><ul className="mt-2">{fresh.map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul></section>}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <h2 className="t3">Du {shortDay(monday)} au {shortDay(addDays(monday, 6))}<span className="small ml-3 font-sans">{total} rendez-vous{linked ? ", synchronisé avec Google" : ""}</span></h2>
        <div className="grid w-full grid-cols-3 gap-3 sm:w-auto">{[["Avant", -7], ["Cette semaine", 0], ["Après", 7]].map(([l, d]) => <Link key={l} href={`/admin/rendez-vous?semaine=${d ? addDays(monday, d as number) : t}`} className="pick h-11 text-center sm:w-[6.6rem] text-[0.875rem]">{l}</Link>)}</div>
      </div>
      <div className="mt-6 hidden grid-cols-7 gap-3 lg:grid">
        {week.map(({ day, list }) => (
          <div key={day} className={`min-h-40 rounded-[1.15rem] p-3 ${day === t ? "bg-sand" : "bg-bg-soft"}`}>
            <p className="mb-3 text-[0.875rem] font-medium first-letter:uppercase">{longDay(day).split(" ").slice(0, 2).join(" ")}</p>
            {google.filter((g) => dayOf(g.starts_at) === day).map((g) => <p key={g.id} className="mb-2 rounded-[0.7rem] border border-line-strong px-3 py-2 text-[0.8125rem] leading-snug text-muted"><span className="tabular-nums">{g.duration >= 1440 ? "Journée" : timeOf(g.starts_at)}</span> {g.title}</p>)}
            {list.map((a) => <a key={a.id} href={`#j-${day}`} className={`mb-2 block rounded-[0.7rem] bg-white px-3 py-2 text-[0.8125rem] leading-snug ${a.status === "annule" || a.status === "absent" ? "opacity-50" : ""}`}><span className="font-medium tabular-nums">{timeOf(a.starts_at!)}</span> {byId.get(a.client_id)?.first_name}<br /><span className="text-muted">{soins.find((s) => s.id === a.soins[0])?.nom}</span></a>)}
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {week.filter((d) => d.list.length).map(({ day, list }) => <section key={day} id={`j-${day}`} className="up self-start p-6"><h3 className="t3 first-letter:uppercase">{longDay(day)}</h3><ul className="mt-1">{list.map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul></section>)}
        {!total && <p className="text-muted">Aucun rendez-vous cette semaine.</p>}
      </div>
      {later.length > 0 && <section className="up mt-10 p-6"><h2 className="t3">Prochains rendez-vous<span className="small ml-3 font-sans">{later.length}</span></h2><ul className="mt-2 lg:grid lg:grid-cols-2 lg:gap-x-12">{later.map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul></section>}
    </>
  );
}
