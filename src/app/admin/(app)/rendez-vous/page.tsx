import Link from "next/link";
import { Agenda } from "@/components/admin/agenda";
import { AppointmentForm } from "@/components/admin/appointment-form";
import { AppointmentRow } from "@/components/admin/appointment-row";
import { BlockForm } from "@/components/admin/block-form";
import { ModalForm } from "@/components/admin/modal-form";
import { SeenButton } from "@/components/admin/seen-button";
import { addDays, dayOf, today } from "@/lib/dates";
import { db, type Appointment, type Client } from "@/lib/db";
import { googleConnected, pull } from "@/lib/google";
import { canMail } from "@/lib/mail";
import { isNew } from "@/lib/new";
import { readSettings, readSoins } from "@/lib/settings";

export default async function RendezVous() {
  const t = today();
  // Google d'abord : un rendez-vous déplacé là-bas doit apparaître au bon endroit ici.
  const [google, linked] = await Promise.all([pull(addDays(t, -31), addDays(t, 185)), googleConnected()]);
  const [appts, clients, settings, all] = await Promise.all([db.list<Appointment>("appointments"), db.list<Client>("clients"), readSettings(), readSoins()]);
  const byId = new Map(clients.map((c) => [c.id, c]));
  const props = { clients, soins: all.filter((s) => !s.zones).map(({ id, nom, duration }) => ({ id, nom, duration })), settings, canMail: canMail() };
  const waiting = appts.filter((a) => a.status === "demande").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const fresh = appts.filter(isNew).sort((a, b) => b.created_at.localeCompare(a.created_at));
  // L'agenda s'ouvre sur aujourd'hui, ou sur le prochain rendez-vous.
  const next = appts.filter((a) => a.starts_at && (a.status === "confirme" || a.status === "demande") && dayOf(a.starts_at) >= t).map((a) => dayOf(a.starts_at!)).sort()[0] ?? t;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-5"><h1 className="t2">Rendez-vous</h1><div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto [&>button]:w-full"><Link href="/admin/importer" className="btn btn-sm">Importer</Link>{linked && <ModalForm label="Bloquer" title="Bloquer un moment"><BlockForm /></ModalForm>}<div className="max-sm:order-first max-sm:col-span-2 max-sm:[&>button]:w-full"><ModalForm label="Nouveau rendez-vous" title="Nouveau rendez-vous" primary><AppointmentForm clients={clients} soins={props.soins} /></ModalForm></div></div></div>
      {linked && <p className="small mt-2">Synchronisé avec Google Agenda.</p>}
      {waiting.length > 0 && <section className="up mt-8 p-6"><h2 className="t3">À confirmer</h2><ul className="mt-2">{waiting.map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul></section>}
      {fresh.length > 0 && <section className="up mt-8 p-6" role="status"><div className="flex items-center justify-between gap-4"><h2 className="t3">Nouveau</h2><SeenButton ids={fresh.map((a) => a.id)} /></div><ul className="mt-2">{fresh.map((a) => <AppointmentRow key={a.id} a={a} client={byId.get(a.client_id)} {...props} />)}</ul></section>}
      <Agenda linked={linked} appts={appts} google={google} today={t} first={next} {...props} />
    </>
  );
}
