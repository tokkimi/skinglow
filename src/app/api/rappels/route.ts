import { addDays, dayOf, today } from "@/lib/dates";
import { db, DEMO, type Appointment, type Client } from "@/lib/db";
import { pull, pushAll } from "@/lib/google";
import { canMail, sendMail } from "@/lib/mail";
import { rappel } from "@/lib/mails";
import { readSettings } from "@/lib/settings";

export const maxDuration = 60;

/** Chaque fin d'après-midi : rappel par e-mail des rendez-vous du lendemain. */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Non", { status: 401 });
  if (DEMO) return Response.json({ envoyes: 0 });
  await pull();
  await pushAll((a) => !a.google_event_id);
  const s = await readSettings(), day = addDays(today(), 1);
  if (!s.auto_reminders) return Response.json({ envoyes: 0 });
  let envoyes = 0, manuels = 0;
  for (const a of await db.list<Appointment>("appointments", { status: "confirme" })) {
    if (!a.starts_at || a.reminded_at || dayOf(a.starts_at) !== day) continue;
    const c = await db.one<Client>("clients", { id: a.client_id });
    if (!c) continue;
    try {
      if (canMail() && c.email) { const m = rappel(a, c, s); await sendMail(c.email, m.subject, m.text, s.email || undefined, m.extra); }
      else { manuels++; continue; }
      await db.update<Appointment>("appointments", { id: a.id, reminded_at: new Date().toISOString() });
      envoyes++;
    } catch (e) { console.error("rappel", e instanceof Error ? e.message : e); manuels++; }
  }
  return Response.json({ envoyes, manuels });
}
