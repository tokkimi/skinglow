import "server-only";
import { noms } from "@/content/soins";
import { addDays, dayOf, longDay, timeOf, today } from "./dates";
import { db, DEMO, type Appointment, type Client } from "./db";
import { open, seal } from "./google";
import { intl } from "./message";
import { readSettings } from "./settings";
import { visitUrl } from "./visit";

/**
 * Envoi automatique depuis le vrai numéro du cabinet. YCloud relie son appli WhatsApp Business à l'API de Meta ;
 * la clé est collée dans Réglages, gardée chiffrée et jamais réaffichée.
 */
const API = "https://api.ycloud.com/v2";
type Kind = "rappel" | "confirme";
type Lien = { cle: string; waba: string; from: string };
type Etat = "absent" | "numero" | "attente" | "refuse" | "pret" | "erreur";
// {{1}} prénom, {{2}} date, {{3}} heure, {{4}} soin, {{5}} lien personnel. Meta relit et approuve ces deux textes.
const MODELES: Record<Kind, { name: string; text: string }> = {
  rappel: { name: "skinglow_rappel", text: "Bonjour {{1}},\n\nPetit rappel de votre rendez-vous chez Skin Glow Geneva, {{2}} à {{3}} : {{4}}.\n\nPour modifier ou annuler votre rendez-vous : {{5}}\n\nÀ bientôt,\nSkin Glow Geneva" },
  confirme: { name: "skinglow_confirmation", text: "Bonjour {{1}},\n\nVotre rendez-vous chez Skin Glow Geneva est confirmé, {{2}} à {{3}} : {{4}}.\n\nPour modifier ou annuler votre rendez-vous : {{5}}\n\nÀ bientôt,\nSkin Glow Geneva" },
};
const EXEMPLE = ["Marie", "mardi 12 janvier", "14:15", "Hydraskin", "https://skinglow-geneva.com/rdv/exemple"];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call<T>(cle: string, path: string, body?: object): Promise<T> {
  const res = await fetch(`${API}${path}`, { method: body ? "POST" : "GET", headers: { "X-API-Key": cle, "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(12_000), cache: "no-store" });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`ycloud ${res.status} ${data?.error?.whatsappApiError?.code ?? data?.error?.code ?? ""}`.trim());
  return data as T;
}
async function lien(): Promise<Lien | null> {
  if (DEMO) return null;
  const r = await db.one<{ id: number; whatsapp: string | null }>("admin", { id: 1 });
  try { return r?.whatsapp ? (JSON.parse(open(r.whatsapp)) as Lien) : null; } catch { return null; }
}

/**
 * Vérifie la clé, retrouve le numéro du cabinet et dépose les deux messages à approuver.
 * Sans numéro connecté, la clé est gardée quand même : le site réessaie à chaque visite des Réglages. Renvoie "" dans ce cas.
 */
export async function brancher(cle: string): Promise<string> {
  type N = { phoneNumber: string; wabaId: string };
  const { items = [] } = await call<{ items?: N[] }>(cle, "/whatsapp/phoneNumbers?limit=100");
  const tel = intl((await readSettings()).phone), n = items.find((x) => intl(x.phoneNumber) === tel) ?? (items.length === 1 ? items[0] : null);
  if (!n) {
    console.log("whatsapp numéros", items.length);
    if (items.length) throw new Error("numero");
    await db.update("admin", { id: "1", whatsapp: seal(JSON.stringify({ cle, waba: "", from: "" } satisfies Lien)) } as never);
    vu = null;
    return "";
  }
  const deja = (await call<{ items?: { name: string }[] }>(cle, `/whatsapp/templates?limit=100&filter.wabaId=${encodeURIComponent(n.wabaId)}`)).items ?? [];
  for (const m of Object.values(MODELES)) if (!deja.some((x) => x.name === m.name)) await call(cle, "/whatsapp/templates", { wabaId: n.wabaId, name: m.name, language: "fr", category: "UTILITY", components: [{ type: "BODY", text: m.text, example: { body_text: [EXEMPLE] } }] });
  await db.update("admin", { id: "1", whatsapp: seal(JSON.stringify({ cle, waba: n.wabaId, from: n.phoneNumber } satisfies Lien)) } as never);
  vu = null;
  return n.phoneNumber;
}
export async function debrancher() { await db.update("admin", { id: "1", whatsapp: null } as never); vu = null; }

let vu: { etat: Etat; from: string; until: number } | null = null;
/** Où en est le branchement : relu chez YCloud au plus une fois toutes les cinq minutes, et toujours avant un envoi. */
export async function etatWhatsapp(frais = false): Promise<{ etat: Etat; from: string }> {
  if (!frais && vu && vu.until > Date.now()) return vu;
  let l = await lien();
  if (!l) return { etat: "absent", from: "" };
  if (!l.from) {
    // La clé attend son numéro : dès qu'il est connecté chez YCloud, tout se branche sans rien recoller.
    try { if (await brancher(l.cle)) l = (await lien())!; } catch (e) { console.error("whatsapp", e instanceof Error ? e.message : e); return { etat: "erreur", from: "" }; }
    if (!l.from) return { etat: "numero", from: "" };
  }
  let etat: Etat = "erreur";
  try {
    const { items = [] } = await call<{ items?: { name: string; status: string }[] }>(l.cle, `/whatsapp/templates?limit=100&filter.wabaId=${encodeURIComponent(l.waba)}`);
    const s = items.find((x) => x.name === MODELES.rappel.name)?.status;
    etat = s === "APPROVED" ? "pret" : s === "PENDING" || s === "IN_APPEAL" ? "attente" : "refuse";
  } catch (e) { console.error("whatsapp", e instanceof Error ? e.message : e); }
  vu = { etat, from: l.from, until: Date.now() + 300_000 };
  return vu;
}
/** Cette cliente a choisi WhatsApp et le message peut partir tout seul. */
export const parWhatsapp = async (a: Appointment, c: Client) => a.remind_by === "whatsapp" && Boolean(intl(c.phone)) && (await etatWhatsapp(true)).etat === "pret";

export async function sendWhatsapp(kind: Kind, a: Appointment, c: Client) {
  const valeurs = [c.first_name || "à vous", longDay(dayOf(a.starts_at!)), timeOf(a.starts_at!), noms(a.soins), visitUrl(a.id)];
  await envoyer(kind, c.phone, valeurs, kind === "rappel");
}
/** Un essai, avec un rendez-vous inventé pour demain. */
export const essai = (phone: string) => envoyer("rappel", phone, [EXEMPLE[0], longDay(addDays(today(), 1)), EXEMPLE[2], EXEMPLE[3], EXEMPLE[4]], true);

async function envoyer(kind: Kind, phone: string, valeurs: string[], suivre: boolean) {
  const l = await lien();
  if (!l?.from) throw new Error("whatsapp non branché");
  const m = await call<{ id?: string; status?: string }>(l.cle, "/whatsapp/messages/sendDirectly", { from: l.from, to: `+${intl(phone)}`, type: "template", template: { name: MODELES[kind].name, language: { code: "fr", policy: "deterministic" }, components: [{ type: "body", parameters: valeurs.map((text) => ({ type: "text", text })) }] } });
  if (m.status === "failed") throw new Error("whatsapp refusé");
  // Accepté ne veut pas dire reçu (numéro sans WhatsApp, crédit épuisé) : on regarde peu après, et l'appelant passe alors à l'e-mail.
  for (let i = 0; suivre && m.id && i < 3; i++) {
    await wait(2500);
    const x = await call<{ status?: string; errorCode?: string }>(l.cle, `/whatsapp/messages/${encodeURIComponent(m.id)}`).catch(() => null);
    if (x?.status === "failed") throw new Error(`whatsapp non reçu ${x.errorCode ?? ""}`.trim());
    if (x?.status === "delivered" || x?.status === "read") return;
  }
}
