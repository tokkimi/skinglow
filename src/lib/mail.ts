import "server-only";
import { address } from "./address";
import { mailHtml, type Facture, type Ligne } from "./mail-html";
import { readSettings } from "./settings";

export type Extra = { details?: Ligne[]; facture?: Facture; titre?: string; pieces?: { nom: string; pdf: Uint8Array }[] };
export const canMail = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
const site = process.env.SITE_URL || "https://skinglow-geneva.com";

/** Part directement du site, au nom de Skin Glow, avec le logo et les couleurs du cabinet. */
export async function sendMail(to: string, subject: string, text: string, replyTo?: string, extra: Extra = {}) {
  const s = await readSettings();
  const html = mailHtml(extra.titre ?? subject, text, { site, address: address(s), phone: s.phone, instagram: s.instagram }, { ...extra, reponse: Boolean(replyTo) });
  const plus = [...(extra.details ?? []), ...(extra.facture ? [...extra.facture.lignes.map((l): Ligne => [`${l.label}${l.qty !== 1 ? ` x ${l.qty}` : ""}`, (l.qty * l.price).toFixed(2)]), ...extra.facture.pied] : [])].map(([k, v]) => `${k} : ${v}`).join("\n");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, html, text: extra.facture ? `${text}\n\n${plus}` : text, ...(replyTo ? { reply_to: replyTo } : {}), ...(extra.pieces?.length ? { attachments: extra.pieces.map((p) => ({ filename: p.nom, content: Buffer.from(p.pdf).toString("base64") })) } : {}) }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`mail ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
}
