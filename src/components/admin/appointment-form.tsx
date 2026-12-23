"use client";
import { useState } from "react";
import { saveAppointment } from "@/app/admin/actions";
import { dayOf, timeOf } from "@/lib/dates";
import type { Appointment, Client } from "@/lib/db";
import { Form } from "./ui";

export type SoinLite = { id: string; nom: string; duration: number | null };
const MOMENT: Record<string, string> = { matin: "10:00", "apres-midi": "14:00", "fin-journee": "17:30" };

export function AppointmentForm({ a, clients, soins, client_id, day, onDone, submit = "Enregistrer" }: { day?: string; a?: Appointment; clients: Client[]; soins: SoinLite[]; client_id?: string; onDone?: () => void; submit?: string }) {
  const [picked, setPicked] = useState(a?.soins ?? []);
  const [who, setWho] = useState(a?.client_id ?? client_id ?? "");
  const [pd, pm] = (a?.preference ?? "").split("|");
  const [duration, setDuration] = useState(a?.duration ?? 60);
  const toggle = (id: string) => { const n = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]; setPicked(n); const d = n.reduce((t, x) => t + (soins.find((s) => s.id === x)?.duration ?? 0), 0); if (d) setDuration(d); };
  return (
    <Form action={saveAppointment} submit={submit} onDone={onDone} className="grid grid-cols-2 gap-5">
      <input type="hidden" name="id" value={a?.id ?? ""} />
      {picked.map((s) => <input key={s} type="hidden" name="soins" value={s} />)}
      <label className="col-span-full"><span className="label">Cliente</span>
        <select className="field" name="client_id" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Nouvelle cliente</option>{[...clients].sort((x, y) => x.first_name.localeCompare(y.first_name)).map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}</select></label>
      {!who && <><label><span className="label">Prénom</span><input className="field" name="first_name" /></label><label><span className="label">Nom</span><input className="field" name="last_name" /></label><label><span className="label">E-mail</span><input className="field" type="email" name="email" /></label><label><span className="label">Téléphone</span><input className="field" type="tel" name="phone" /></label></>}
      <div className="col-span-full"><span className="label">Soins</span><div className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3">{soins.map((s) => <button key={s.id} type="button" aria-pressed={picked.includes(s.id)} onClick={() => toggle(s.id)} className="pick min-h-12 px-2 py-2 text-[0.875rem]">{s.nom}</button>)}</div></div>
      <label><span className="label">Jour</span><input className="field" type="date" name="day" required defaultValue={a?.starts_at ? dayOf(a.starts_at) : pd || day || ""} /></label>
      <label><span className="label">Heure</span><input className="field" type="time" name="time" required defaultValue={a?.starts_at ? timeOf(a.starts_at) : MOMENT[pm] ?? ""} /></label>
      <label><span className="label">Durée (min)</span><input className="field" type="number" name="duration" min={10} max={480} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} /></label>
      <label><span className="label">Statut</span><select className="field" name="status" defaultValue={a?.status ?? "confirme"}><option value="confirme">Confirmé</option><option value="demande">À confirmer</option><option value="honore">Venue</option><option value="absent">Absente</option><option value="annule">Annulé</option></select></label>
      <label className="col-span-full"><span className="label">Rappels par</span><select className="field" name="remind_by" defaultValue={a?.remind_by ?? "whatsapp"}><option value="whatsapp">WhatsApp</option><option value="email">E-mail</option></select></label>
      <label className="col-span-full"><span className="label">Note interne</span><textarea className="field min-h-20" name="note" defaultValue={a?.note} /></label>
    </Form>
  );
}
