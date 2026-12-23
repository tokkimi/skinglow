import "server-only";
import { noms } from "@/content/soins";
import { dayOf, longDay, timeOf } from "./dates";
import { db, type Appointment, type Client } from "./db";
import { push } from "./google";
import { canMail, sendMail } from "./mail";
import { changement, confirmation, deplaceParCabinet, nom, reservation, type Mail } from "./mails";
import { intl } from "./message";
import { readSettings, type Settings } from "./settings";
import { canWhatsapp, sendWhatsapp } from "./whatsapp";

/** Où la gérante reçoit ses alertes : l'adresse des Réglages, sinon une adresse privée jamais affichée sur le site. */
const gerante = (s: Settings) => s.email || process.env.MAIL_ALERTES || "";
const envoyer = (to: string, m: Mail, repondre?: string) => sendMail(to, m.subject, m.text, repondre || undefined, m.extra);
const lancer = async (jobs: Promise<unknown>[]) => { for (const r of await Promise.allSettled(jobs)) if (r.status === "rejected") console.error("notification", r.reason instanceof Error ? r.reason.message : r.reason); };
const confirme = (a: Appointment) => db.update<Appointment>("appointments", { id: a.id, confirmed_at: new Date().toISOString() });

/** Nouveau rendez-vous pris en ligne : agenda Google, message à la gérante, e-mail à la cliente. */
export async function notifyBooking(a: Appointment, c: Client, phone: string, s: Settings) {
  const jobs: Promise<unknown>[] = [push(a.id)];
  if (!a.starts_at) return lancer(jobs);
  const day = longDay(dayOf(a.starts_at)), time = timeOf(a.starts_at), attente = a.status === "demande", to = gerante(s), m = reservation(a, c, phone, s);
  if (canMail() && to) jobs.push(envoyer(to, m.gerante, c.email));
  if (canWhatsapp() && s.phone) jobs.push(sendWhatsapp(intl(s.phone), [nom(c), day, time, noms(a.soins)]));
  // La cliente a toujours une trace écrite, même si elle préfère WhatsApp pour le rappel.
  if (canMail() && c.email) jobs.push(envoyer(c.email, m.cliente, s.email).then(() => (attente ? null : confirme(a))));
  if (!attente && a.remind_by === "whatsapp" && canWhatsapp()) jobs.push(sendWhatsapp(intl(phone), [c.first_name, day, time, noms(a.soins)]));
  await lancer(jobs);
}

/** La cliente a déplacé, annulé ou répondu : l'agenda suit, la gérante est prévenue et la cliente reçoit sa confirmation. */
export async function notifyChange(a: Appointment) {
  const jobs: Promise<unknown>[] = [push(a.id)];
  const s = await readSettings(), c = await db.one<Client>("clients", { id: a.client_id }), m = c && changement(a, c), to = gerante(s);
  if (canMail() && c && m) {
    if (to) jobs.push(envoyer(to, m.gerante, c.email));
    if (c.email) jobs.push(envoyer(c.email, m.cliente, s.email));
  }
  await lancer(jobs);
}

/** La gérante confirme une demande ou change l'heure d'un rendez-vous confirmé : la cliente est prévenue aussitôt. Renvoie l'adresse touchée. */
export async function notifyFromAdmin(before: Appointment, a: Appointment): Promise<string | null> {
  if (!canMail() || a.status !== "confirme" || !a.starts_at || Date.parse(a.starts_at) < Date.now()) return null;
  const nouveau = before.status === "demande", bouge = before.status === "confirme" && before.starts_at && Date.parse(before.starts_at) !== Date.parse(a.starts_at);
  if (!nouveau && !bouge) return null;
  const c = await db.one<Client>("clients", { id: a.client_id }), s = await readSettings();
  if (!c?.email) return null;
  await envoyer(c.email, nouveau ? confirmation(a, c, s) : deplaceParCabinet(a, c, before.starts_at!), s.email);
  await confirme(a);
  return c.email;
}
