import "server-only";
import { noms } from "@/content/soins";
import { dayOf, longDay, timeOf } from "./dates";
import { db, type Appointment, type Client } from "./db";
import { push } from "./google";
import { canMail, sendMail } from "./mail";
import { fill, intl } from "./message";
import type { Settings } from "./settings";
import { canWhatsapp, sendWhatsapp } from "./whatsapp";

/** Nouveau rendez-vous pris en ligne : agenda Google, message à la gérante, confirmation à la cliente. */
export async function notifyBooking(a: Appointment, c: Client, phone: string, s: Settings) {
  const jobs: Promise<unknown>[] = [push(a.id)];
  const [d, m] = a.preference.split("|");
  const day = a.starts_at ? longDay(dayOf(a.starts_at)) : longDay(d), time = a.starts_at ? timeOf(a.starts_at) : m, who = `${c.first_name} ${c.last_name}`.trim();
  if (canMail() && s.email) jobs.push(sendMail(s.email, `${a.status === "demande" ? "Rendez-vous à confirmer" : "Nouveau rendez-vous"} : ${who}, ${day}`, `${who}\n${day}, ${time}\n${noms(a.soins)}\n\n${phone}\n${c.email}\nRappel souhaité : ${a.remind_by === "email" ? "e-mail" : "WhatsApp"}${a.message ? `\n\n${a.message}` : ""}`, c.email));
  if (canWhatsapp() && s.phone) jobs.push(sendWhatsapp(intl(s.phone), [who, day, time, noms(a.soins)]));
  if (a.starts_at && a.status === "confirme") {
    const send = a.remind_by === "email" ? canMail() && c.email && sendMail(c.email, fill(s.confirm_subject, a, c, s), fill(s.confirm, a, c, s), s.email || undefined) : canWhatsapp() && sendWhatsapp(intl(phone), [c.first_name, day, time, noms(a.soins)]);
    if (send) jobs.push(send.then(() => db.update<Appointment>("appointments", { id: a.id, confirmed_at: new Date().toISOString() })));
  }
  for (const r of await Promise.allSettled(jobs)) if (r.status === "rejected") console.error("notification", r.reason instanceof Error ? r.reason.message : r.reason);
}
