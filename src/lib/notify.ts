import "server-only";
import { db, type Appointment, type Client } from "./db";
import { push } from "./google";
import { canMail, sendMail } from "./mail";
import { changement, confirmation, deplaceParCabinet, reservation, type Mail } from "./mails";
import { parWhatsapp, sendWhatsapp } from "./whatsapp";
import { readSettings, type Settings } from "./settings";

/** Où la gérante reçoit ses alertes : l'adresse des Réglages, sinon une adresse privée jamais affichée sur le site. */
const gerante = (s: Settings) => s.email || process.env.MAIL_ALERTES || "";
const envoyer = (to: string, m: Mail, repondre?: string) => sendMail(to, m.subject, m.text, repondre || undefined, m.extra);
const lancer = async (jobs: Promise<unknown>[]) => { for (const r of await Promise.allSettled(jobs)) if (r.status === "rejected") console.error("notification", r.reason instanceof Error ? r.reason.message : r.reason); };
const confirme = (a: Appointment) => db.update<Appointment>("appointments", { id: a.id, confirmed_at: new Date().toISOString() });

/** Nouveau rendez-vous pris en ligne : agenda Google, message à la gérante, e-mail à la cliente. */
export async function notifyBooking(a: Appointment, c: Client, phone: string, s: Settings) {
  const jobs: Promise<unknown>[] = [push(a.id)];
  if (!a.starts_at) return lancer(jobs);
  const attente = a.status === "demande", to = gerante(s), m = reservation(a, c, phone, s);
  if (canMail() && to) jobs.push(envoyer(to, m.gerante, c.email));
  if (canMail() && c.email) jobs.push(envoyer(c.email, m.cliente, s.email).then(() => (attente ? null : confirme(a))));
  // L'e-mail garde l'adresse et le lien ; WhatsApp s'ajoute pour celles qui l'ont choisi.
  if (!attente && (await parWhatsapp(a, c))) jobs.push(sendWhatsapp("confirme", a, c));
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
  if (a.status !== "confirme" || !a.starts_at || Date.parse(a.starts_at) < Date.now()) return null;
  const nouveau = before.status === "demande", bouge = before.status === "confirme" && before.starts_at && Date.parse(before.starts_at) !== Date.parse(a.starts_at);
  if (!nouveau && !bouge) return null;
  const c = await db.one<Client>("clients", { id: a.client_id }), s = await readSettings();
  if (c && (await parWhatsapp(a, c))) await sendWhatsapp("confirme", a, c).catch((e) => console.error("whatsapp", e instanceof Error ? e.message : e));
  if (!canMail() || !c?.email) return null;
  await envoyer(c.email, nouveau ? confirmation(a, c, s) : deplaceParCabinet(a, c, before.starts_at!), s.email);
  await confirme(a);
  return c.email;
}
