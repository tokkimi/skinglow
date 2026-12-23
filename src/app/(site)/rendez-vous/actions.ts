"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { noms, SOINS } from "@/content/soins";
import { longDay, toInstant } from "@/lib/dates";
import { db, DEMO, type Account, type Appointment, type Client } from "@/lib/db";
import { currentAccount } from "@/lib/account";
import { pull } from "@/lib/google";
import { canMail, sendMail } from "@/lib/mail";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { publicData, readSettings } from "@/lib/settings";
import { hasHours, openDays } from "@/lib/slots";
import { record } from "@/lib/track";

const schema = z.object({
  soins: z.array(z.enum(SOINS.map((s) => s.id) as [string, ...string[]])).min(1).max(5),
  day: z.string().regex(/^\d{4}-\d\d-\d\d$/),
  time: z.string().regex(/^(\d\d:\d\d|matin|apres-midi|fin-journee)$/),
  first_name: z.string().trim().min(1).max(60),
  last_name: z.string().trim().min(1).max(60),
  email: z.email().max(120),
  phone: z.string().trim().regex(/^[+\d][\d\s().-]{7,20}$/),
  remind_by: z.enum(["whatsapp", "email"]),
  message: z.string().trim().max(1200),
  scan: z.string().max(600),
  website: z.string().max(0), // champ piège pour les robots
});
export type BookingInput = z.input<typeof schema>;

export async function busySlots() {
  if (DEMO) return [];
  const google = await pull();
  const own = (await db.list<Appointment>("appointments")).filter((a) => a.starts_at && (a.status === "confirme" || a.status === "demande")).map((a) => ({ starts_at: a.starts_at, duration: a.duration }));
  return [...own, ...google.map(({ starts_at, duration }) => ({ starts_at, duration }))];
}
export const visitLength = async (ids: string[]) => {
  const { soins } = await publicData();
  return Math.max(30, ids.reduce((n, id) => n + (soins.find((s) => s.id === id)?.duration ?? 60), 0));
};

export async function book(input: BookingInput): Promise<{ ok: true; ref?: string } | { ok: false; error: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Vérifiez votre nom, votre e-mail et votre numéro de téléphone." };
  if (DEMO) return { ok: false, error: "La réservation en ligne ouvre bientôt. Écrivez-nous sur WhatsApp." };
  const h = { headers: await headers() } as unknown as Request;
  if (!rateLimit(`book:${clientIp(h)}`, 5, 3600_000)) return { ok: false, error: "Trop de demandes envoyées. Écrivez-nous sur WhatsApp." };
  const d = parsed.data;
  try {
    const s = await readSettings();
    const duration = await visitLength(d.soins);
    const exact = /\d/.test(d.time);
    if (exact || hasHours(s.hours)) {
      const free = openDays(s.hours, s.slot, duration, await busySlots()).find((x) => x.day === d.day);
      if (!free?.slots.includes(d.time)) return { ok: false, error: "Ce créneau vient d’être pris. Choisissez-en un autre." };
    }
    const email = d.email.toLowerCase();
    // On retrouve la cliente par son e-mail, sans jamais écraser sa fiche depuis le site.
    const me = await currentAccount();
    // Une fiche déjà connue n'est jamais reliée d'office : seul le cabinet peut le faire.
    const client = (await db.one<Client>("clients", { email })) ?? (await db.insert<Client>("clients", { account_id: me?.id ?? null, first_name: d.first_name, last_name: d.last_name, email, phone: d.phone }));
    const saved = await db.insert<Appointment>("appointments", {
      client_id: client.id, account_id: me?.id ?? client.account_id ?? null, soins: d.soins, remind_by: d.remind_by, duration, status: "demande", source: d.scan ? "scan" : "site",
      starts_at: exact ? toInstant(d.day, d.time) : null, preference: exact ? "" : `${d.day}|${d.time}`,
      message: [d.message, d.scan && `Observations du scan : ${d.scan}`, client.phone && client.phone !== d.phone && `Téléphone indiqué : ${d.phone}`].filter(Boolean).join("\n"),
    });
    await record(h, "booking");
    if (canMail() && s.email)
      await sendMail(s.email, `Demande de rendez-vous : ${d.first_name} ${d.last_name}`, `${noms(d.soins)}\n${longDay(d.day)}, ${d.time}\n${d.phone}\n${d.email}\nRappels : ${d.remind_by === "email" ? "e-mail" : "WhatsApp"}\n\n${d.message}`, d.email).catch((e) => console.error(e));
    if (me) await db.update<Account>("accounts", { id: me.id, cart: me.cart.filter((x) => !d.soins.includes(x)) });
    return me ? { ok: true } : { ok: true, ref: saved.id };
  } catch (e) {
    console.error("booking", e);
    return { ok: false, error: "La demande n’est pas partie. Réessayez, ou écrivez-nous sur WhatsApp." };
  }
}
