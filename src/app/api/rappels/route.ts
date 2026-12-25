import { addDays, dayOf, today } from "@/lib/dates";
import { db, DEMO, type Appointment, type Client } from "@/lib/db";
import { pull, pushAll } from "@/lib/google";
import { canMail, sendMail } from "@/lib/mail";
import { rappel } from "@/lib/mails";
import { parWhatsapp, sendWhatsapp } from "@/lib/whatsapp";
import { readSettings } from "@/lib/settings";

export const maxDuration = 300;

/** Chaque fin d'après-midi : rappel des rendez-vous du lendemain, sur WhatsApp ou par e-mail selon le choix de la cliente. */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Non", { status: 401 });
  if (DEMO) return Response.json({ envoyes: 0 });
  await pull();
  await pushAll((a) => !a.google_event_id);
  const s = await readSettings(), day = addDays(today(), 1);
  if (!s.auto_reminders) return Response.json({ envoyes: 0 });
  let envoyes = 0, manuels = 0;
  for (const a of await db.list<Appointment>("appointments", { status: "confirme" })) {
    if (!a.starts_at || dayOf(a.starts_at) !== day) continue;
    // Un rappel envoyé à la main plusieurs jours avant ne remplace pas celui de la veille.
    if (a.reminded_at && Date.parse(a.starts_at) - Date.parse(a.reminded_at) < 36 * 3600_000) continue;
    const c = await db.one<Client>("clients", { id: a.client_id });
    if (!c) continue;
    try {
      const wa = (await parWhatsapp(a, c)) && (await sendWhatsapp("rappel", a, c).then(() => true, (e) => { console.error("rappel", e instanceof Error ? e.message : e); return false; }));
      // WhatsApp absent ou refusé : le rappel part par e-mail plutôt que pas du tout.
      if (wa) { /* envoyé */ }
      else if (canMail() && c.email) { const m = rappel(a, c, s); await sendMail(c.email, m.subject, m.text, s.email || undefined, m.extra); }
      else { manuels++; continue; }
      await db.update<Appointment>("appointments", { id: a.id, reminded_at: new Date().toISOString() });
      envoyes++;
    } catch (e) { console.error("rappel", e instanceof Error ? e.message : e); manuels++; }
  }
  return Response.json({ envoyes, manuels });
}
