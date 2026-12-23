import "server-only";
import { createHmac } from "node:crypto";
import { same } from "./auth";
import { dayOf, fullDay } from "./dates";
import { db, type Appointment, type Client, type Invoice } from "./db";
import { sendMail } from "./mail";
import { document } from "./mails";
import { invoicePdf, type Doc } from "./pdf";
import { readSettings } from "./settings";

/** Lien personnel vers une facture ou un reçu : il ouvre ce document, et rien d'autre. */
const sign = (doc: Doc, id: string) => createHmac("sha256", process.env.APP_SECRET ?? "demo").update(`${doc}.${id}`).digest("hex").slice(0, 40);
const base = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const docUrl = (doc: Doc, id: string) => `${base}/documents/${doc}/${id}.${sign(doc, id)}`;
export const docName = (doc: Doc, i: Invoice) => `${doc === "recu" ? "Recu" : "Facture"}-Skin-Glow-${i.number}.pdf`;

export async function readDoc(doc: Doc, id: string) {
  const i = await db.one<Invoice>("invoices", { id });
  if (!i || i.status === "annulee" || (doc === "recu" && (i.status !== "payee" || !i.paid_at))) return null;
  const [c, a, s] = await Promise.all([db.one<Client>("clients", { id: i.client_id }), i.appointment_id ? db.one<Appointment>("appointments", { id: i.appointment_id }) : null, readSettings()]);
  return c ? { i, c, a, s, pdf: () => invoicePdf(doc, i, c, s, a?.starts_at ? fullDay(dayOf(a.starts_at)) : null) } : null;
}
export async function docByToken(doc: Doc, token: string) {
  const [id, sig] = token.split(".");
  return /^[0-9a-f-]{36}$/.test(id ?? "") && sig && same(sig, sign(doc, id)) ? readDoc(doc, id) : null;
}
export async function sendDoc(doc: Doc, id: string) {
  const d = await readDoc(doc, id);
  if (!d?.c.email) return null;
  const m = document(doc, d.i, d.c, d.s, docUrl(doc, id), d.a);
  await sendMail(d.c.email, m.subject, m.text, d.s.email || undefined, { ...m.extra, pieces: [{ nom: docName(doc, d.i), pdf: await d.pdf() }] });
  return d.c.email;
}
