import "server-only";
import { noms } from "@/content/soins";
import { dayOf, longDay, timeOf } from "./dates";
import { db, type Appointment, type Client } from "./db";
import { push } from "./google";
import { canMail, sendMail } from "./mail";
import { change } from "./change";
import { fill, GERER, intl, visitLines } from "./message";
import { readSettings, type Settings } from "./settings";
import { visitUrl } from "./visit";
import { canWhatsapp, sendWhatsapp } from "./whatsapp";

/** Nouveau rendez-vous pris en ligne : agenda Google, message à la gérante, confirmation à la cliente. */
export async function notifyBooking(a: Appointment, c: Client, phone: string, s: Settings) {
  const jobs: Promise<unknown>[] = [push(a.id)];
  const [d, m] = a.preference.split("|");
  const day = a.starts_at ? longDay(dayOf(a.starts_at)) : longDay(d), time = a.starts_at ? timeOf(a.starts_at) : m, who = `${c.first_name} ${c.last_name}`.trim();
  if (canMail() && s.email) jobs.push(sendMail(s.email, `${a.status === "demande" ? "Rendez-vous à confirmer" : "Nouveau rendez-vous"} : ${who}, ${day}`, `${who}\n${day}, ${time}\n${noms(a.soins)}\n\n${phone}\n${c.email}\nRappel souhaité : ${a.remind_by === "email" ? "e-mail" : "WhatsApp"}${a.message ? `\n\n${a.message}` : ""}`, c.email));
  if (canWhatsapp() && s.phone) jobs.push(sendWhatsapp(intl(s.phone), [who, day, time, noms(a.soins)]));
  if (a.starts_at && a.status === "confirme") {
    const send = a.remind_by === "email" ? canMail() && c.email && sendMail(c.email, fill(s.confirm_subject, a, c, s), `${fill(s.confirm, a, c, s)}\n\n${GERER}${visitUrl(a.id)}`, s.email || undefined, { details: visitLines(a, "confirme") }) : canWhatsapp() && sendWhatsapp(intl(phone), [c.first_name, day, time, noms(a.soins)]);
    if (send) jobs.push(send.then(() => db.update<Appointment>("appointments", { id: a.id, confirmed_at: new Date().toISOString() })));
  }
  for (const r of await Promise.allSettled(jobs)) if (r.status === "rejected") console.error("notification", r.reason instanceof Error ? r.reason.message : r.reason);
}

/** La cliente a déplacé, annulé ou répondu : l'agenda suit et la gérante est prévenue. */
export async function notifyChange(a: Appointment) {
  await push(a.id);
  const s = await readSettings(), c = await db.one<Client>("clients", { id: a.client_id }), k = change(a);
  if (!canMail() || !s.email || !c || !k || !a.starts_at) return;
  const at = (iso: string) => `${longDay(dayOf(iso))} à ${timeOf(iso)}`, who = `${c.first_name} ${c.last_name}`.trim();
  const what = { annule: "a annulé", deplace: "a déplacé", accepte: "a accepté le nouvel horaire de", refuse: "garde l’horaire actuel de", propose: "" }[k.kind];
  await sendMail(s.email, `${who} ${what} son rendez-vous`, `${who} ${what} son rendez-vous.\n\n${at(a.starts_at)}${k.kind === "deplace" ? `\nAvant : ${at(k.at)}` : ""}\n${noms(a.soins)}\n\n${c.phone}`, c.email || undefined);
}
