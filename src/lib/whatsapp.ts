import "server-only";
import { noms } from "@/content/soins";
import { dayOf, longDay, timeOf } from "./dates";
import type { Appointment, Client } from "./db";
import { intl } from "./message";
import { visitUrl } from "./visit";

/** Envoi automatique depuis le numéro du cabinet : Telnyx relie l'appli WhatsApp Business à l'API de Meta. */
const API = "https://api.telnyx.com/v2/messages", MODELE = { rappel: "rendez_vous_rappel", confirme: "rendez_vous_confirme" };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const canWhatsapp = () => Boolean(process.env.TELNYX_API_KEY && process.env.TELNYX_PROFILE_ID && process.env.WHATSAPP_FROM);
/** Cette cliente a choisi WhatsApp et on peut le lui envoyer. */
export const parWhatsapp = (a: Appointment, c: Client) => a.remind_by === "whatsapp" && canWhatsapp() && Boolean(intl(c.phone));

/** Modèles approuvés par Meta : {{1}} prénom, {{2}} date, {{3}} heure, {{4}} soin, {{5}} lien personnel. */
export async function sendWhatsapp(kind: keyof typeof MODELE, a: Appointment, c: Client) {
  const headers = { Authorization: `Bearer ${process.env.TELNYX_API_KEY}`, "Content-Type": "application/json" };
  const parameters = [c.first_name || "à vous", longDay(dayOf(a.starts_at!)), timeOf(a.starts_at!), noms(a.soins), visitUrl(a.id)].map((text) => ({ type: "text", text }));
  const res = await fetch(`${API}/whatsapp`, {
    method: "POST", headers, signal: AbortSignal.timeout(12_000),
    body: JSON.stringify({ from: process.env.WHATSAPP_FROM, to: `+${intl(c.phone)}`, messaging_profile_id: process.env.TELNYX_PROFILE_ID, whatsapp_message: { type: "template", template: { name: MODELE[kind], language: { policy: "deterministic", code: "fr" }, components: [{ type: "body", parameters }] } } }),
  });
  if (!res.ok) throw new Error(`whatsapp ${res.status}`);
  if (kind === "confirme") return; // l'e-mail de confirmation part de toute façon
  const id = (await res.json().catch(() => null))?.data?.id;
  // Accepté ne veut pas dire reçu (numéro sans WhatsApp, modèle refusé) : on regarde peu après, et l'appelant passe alors à l'e-mail.
  for (let i = 0; id && i < 3; i++) {
    await wait(2500);
    const r = await fetch(`${API}/${id}`, { headers, signal: AbortSignal.timeout(8_000) }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    const etat = r?.data?.to?.[0]?.status as string | undefined;
    if (etat && /failed|rejected|undeliver/.test(etat)) throw new Error(`whatsapp ${etat}`);
    if (etat === "delivered" || etat === "read") return;
  }
}
