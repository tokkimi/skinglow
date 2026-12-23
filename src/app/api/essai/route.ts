import { createHash, randomUUID } from "node:crypto";
import { addDays, longDay, toInstant, today } from "@/lib/dates";
import type { Appointment, Client, Invoice } from "@/lib/db";
import { docName, docUrl } from "@/lib/doc";
import { sendMail } from "@/lib/mail";
import { changement, confirmation, deplaceParCabinet, document, rappel, reservation, type Mail } from "@/lib/mails";
import { ANNULE, fill, PROPOSE, visitLines } from "@/lib/message";
import { invoicePdf } from "@/lib/pdf";
import { readSettings } from "@/lib/settings";
import { visitUrl } from "@/lib/visit";

export const maxDuration = 60;
const CLE = "7aebb4d1983923320cc11d6cbaa30b3b16bf02675477acbbc9df37b3dcd6b660";
let parti = false;

/** Provisoire : un exemplaire de chaque e-mail à la seule adresse d'essai réglée sur l'hébergeur. À retirer après l'essai. */
export async function GET(q: Request) {
  const to = process.env.MAIL_ESSAI, u = new URL(q.url);
  if (!to || createHash("sha256").update(u.searchParams.get("cle") ?? "").digest("hex") !== CLE) return new Response("Non", { status: 404 });
  if (parti) return new Response("Déjà envoyé");
  parti = true;
  const s = await readSettings(), t = toInstant(addDays(today(), 7), "14:30"), avant = toInstant(addDays(today(), 6), "10:00");
  const c = { id: randomUUID(), account_id: null, first_name: "Sia", last_name: "Exemple", email: to, phone: "+41 79 000 00 00", notes: "", created_at: "" } as Client;
  const a = (x: Partial<Appointment> = {}) => ({ id: randomUUID(), client_id: c.id, account_id: null, soins: ["korean-glass-skin"], starts_at: t, duration: 90, preference: "", status: "confirme", note: "", message: "", source: "site", remind_by: "email", ...x }) as Appointment;
  const i = (x: Partial<Invoice> = {}) => ({ id: randomUUID(), number: `${today().slice(0, 4)}-EXEMPLE`, client_id: c.id, appointment_id: null, date: today(), due: addDays(today(), 30), lines: [{ label: "Korean Glass Skin", qty: 1, price: 150 }], vat_rate: 0, total: 150, vat: 0, status: "a_payer", paid_at: null, method: "", note: "", ...x }) as Invoice;
  const p = a({ preference: `propose|${toInstant(addDays(today(), 8), "11:00")}` });
  const libre = (x: string, k: Appointment) => fill(x, k, c, s).replaceAll("{lien}", visitUrl(k.id)).replaceAll("{nouveau}", `${longDay(addDays(today(), 8))} à 11:00`);
  const paye = i({ status: "payee", paid_at: today(), method: "TWINT" }), du = i();
  const demande = reservation(a({ status: "demande" }), c, c.phone, s), pris = reservation(a(), c, c.phone, s);
  const k = (preference: string, x: Partial<Appointment> = {}) => changement(a({ preference, ...x }), c)!;
  const dep = k(`deplace|${avant}`), acc = k(`accepte|${avant}`), ref = k(`refuse|${avant}`), ann = k("annule", { status: "annule" });
  const doc = async (d: "facture" | "recu", f: Invoice): Promise<Mail> => { const m = document(d, f, c, s, docUrl(d, f.id), a()); return { ...m, extra: { ...m.extra, pieces: [{ nom: docName(d, f), pdf: await invoicePdf(d, f, c, s) }] } }; };
  const tous: Mail[] = [
    demande.cliente, confirmation(a(), c, s), rappel(a(), c, s), dep.cliente, k(`deplace|${avant}`, { status: "demande" }).cliente, deplaceParCabinet(a(), c, avant),
    { subject: "Un autre horaire pour votre rendez-vous", text: libre(PROPOSE, p), extra: { details: visitLines(p, "propose") } }, acc.cliente, ref.cliente, ann.cliente,
    { subject: "Votre rendez-vous est annulé", text: libre(ANNULE, a()), extra: { details: visitLines(a(), "annule") } },
    await doc("facture", du), await doc("recu", paye),
    pris.gerante, demande.gerante, dep.gerante, acc.gerante, ref.gerante, ann.gerante,
  ];
  const vus: string[] = [];
  for (const [n, m] of tous.entries()) {
    try { await sendMail(to, `[Test ${n + 1}/${tous.length}] ${m.subject}`, m.text, undefined, { titre: m.subject, ...m.extra }); vus.push(`ok ${m.subject}`); }
    catch (e) { vus.push(`ÉCHEC ${m.subject} : ${e instanceof Error ? e.message : ""}`); }
    await new Promise((r) => setTimeout(r, 600));
  }
  return new Response(vus.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
