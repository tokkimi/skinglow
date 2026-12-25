import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { noms } from "@/content/soins";
import { readSoins, type Hours } from "./settings";
import { addDays, toInstant, today, TZ, weekday } from "./dates";
import { db, DEMO, type Appointment, type Client } from "./db";

/**
 * Google Agenda, dans les deux sens. Le site écrit les rendez-vous confirmés
 * dans l'agenda du cabinet, et lit ce qui y est déjà pour bloquer les créneaux
 * et suivre un rendez-vous déplacé ou supprimé côté Google.
 */
const API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const MARK = "skinglow", ABSENCE = "skinglow_absence";
export const canGoogle = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && !DEMO);

const key = () => createHash("sha256").update(`google|${process.env.APP_SECRET}`).digest();
export const seal = (v: string) => { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv); const b = Buffer.concat([c.update(v, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString("base64"); };
export const open = (v: string) => { const b = Buffer.from(v, "base64"), d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); };

type Row = { id: number; google_token: string | null };
const row = () => db.one<Row>("admin", { id: 1 });
export const googleConnected = async () => canGoogle() && Boolean((await row())?.google_token);
export const redirectUri = (origin: string) => `${origin}/api/google/retour`;

export function consentUrl(origin: string, state: string) {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(origin), response_type: "code", scope: "https://www.googleapis.com/auth/calendar.events", access_type: "offline", prompt: "consent", state }).toString();
  return u.toString();
}
async function token(params: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, ...params }), signal: AbortSignal.timeout(10_000), cache: "no-store" });
  const data = (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !data.access_token) throw new Error(`google token: ${data.error ?? res.status}`);
  return data as { access_token: string; refresh_token?: string; expires_in: number };
}
export async function connect(origin: string, code: string) {
  const t = await token({ code, redirect_uri: redirectUri(origin), grant_type: "authorization_code" });
  if (!t.refresh_token) throw new Error("google: pas de jeton durable");
  await db.update("admin", { id: "1", google_token: seal(t.refresh_token) } as never);
  cache = null;
}
export async function disconnect() { await db.update("admin", { id: "1", google_token: null } as never); cache = null; }

let cache: { token: string; until: number } | null = null;
async function access() {
  if (cache && cache.until > Date.now()) return cache.token;
  const r = await row();
  if (!r?.google_token) return null;
  const t = await token({ refresh_token: open(r.google_token), grant_type: "refresh_token" });
  cache = { token: t.access_token, until: Date.now() + (t.expires_in - 120) * 1000 };
  return cache.token;
}
async function call(path: string, method = "GET", body?: object) {
  const t = await access();
  if (!t) return null;
  return fetch(`${API}${path}`, { method, headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10_000), cache: "no-store" });
}

const live = (a: Appointment) => a.status === "confirme" || a.status === "demande";
/** Ce que le site a écrit en dernier dans l'événement : si l'heure de Google s'en écarte, c'est qu'on l'a déplacé là-bas. */
const stamp = (starts_at: string, duration: number) => `${new Date(starts_at).toISOString()}|${duration}`;
const gone = (res: Response | null) => Boolean(res && (res.ok || res.status === 404 || res.status === 410));

/** Reporte un rendez-vous dans l'agenda. Une panne de Google ne bloque jamais l'admin. */
export async function push(id: string) {
  if (!canGoogle()) return;
  try {
    const a = await db.one<Appointment>("appointments", { id });
    if (!a) return;
    const keep = a.starts_at && ["demande", "confirme", "honore", "absent"].includes(a.status);
    if (!keep) {
      if (a.google_event_id && gone(await call(`/${a.google_event_id}`, "DELETE"))) { await db.update<Appointment>("appointments", { id, google_event_id: "" }); }
      return;
    }
    const c = await db.one<Client>("clients", { id: a.client_id });
    await readSoins(); // pour les noms des prestations ajoutées
    const event = {
      summary: `${a.status === "demande" ? "À confirmer : " : ""}${[`${c?.first_name ?? ""} ${c?.last_name ?? ""}`.trim(), noms(a.soins)].filter(Boolean).join(", ")}`,
      description: [c?.phone, c?.email, a.note].filter(Boolean).join("\n"),
      start: { dateTime: new Date(a.starts_at!).toISOString() }, end: { dateTime: new Date(Date.parse(a.starts_at!) + a.duration * 60_000).toISOString() },
      extendedProperties: { private: { [MARK]: id, vu: stamp(a.starts_at!, a.duration) } },
    };
    let res = await call(a.google_event_id ? `/${a.google_event_id}` : "", a.google_event_id ? "PATCH" : "POST", event);
    if (res && (res.status === 404 || res.status === 410)) res = await call("", "POST", event);
    if (!res) return;
    if (!res.ok) throw new Error(`event ${res.status}`);
    const saved = (await res.json()) as { id: string };
    if (saved.id !== a.google_event_id) await db.update<Appointment>("appointments", { id, google_event_id: saved.id });
  } catch (e) { console.error("google push", e instanceof Error ? e.message : e); }
}
/** Renvoie tous les rendez-vous à venir : à la connexion, puis chaque soir pour rattraper une panne éventuelle. */
export async function pushAll(filter: (a: Appointment) => boolean = () => true) {
  if (!(await googleConnected())) return;
  for (const a of await db.list<Appointment>("appointments")) if (a.starts_at && live(a) && Date.parse(a.starts_at) > Date.now() && filter(a)) await push(a.id);
}
/** À appeler avant d'effacer un rendez-vous ou une fiche. */
export const drop = async (eventId: string) => { if (eventId && canGoogle()) await call(`/${eventId}`, "DELETE").catch(() => null); };

/** Bloque un moment depuis l'admin : l'événement vit dans Google Agenda, et le site le relit comme les autres. */
export async function block(title: string, from: { day: string; time?: string }, to: { day: string; time?: string }) {
  const at = (x: { day: string; time?: string }) => (x.time ? { dateTime: toInstant(x.day, x.time) } : { date: x.day });
  // Google compte le dernier jour d'une journée entière comme exclu.
  const res = await call("", "POST", { summary: title, start: at(from), end: at(to.time ? to : { day: addDays(to.day, 1) }), transparency: "opaque", extendedProperties: { private: { [ABSENCE]: "1" } } });
  if (!res?.ok) throw new Error(`block ${res?.status ?? "non connecté"}`);
}
/** Ne retire que ce qui a été bloqué depuis l'admin, jamais un événement personnel. */
export async function unblock(id: string) {
  const res = await call(`/${encodeURIComponent(id)}`);
  if (!res?.ok || !((await res.json()) as GEvent).extendedProperties?.private?.[ABSENCE]) throw new Error("unblock");
  if (!gone(await call(`/${encodeURIComponent(id)}`, "DELETE"))) throw new Error("unblock");
}

const RR = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
/** Les pauses de la semaine, réglées dans l'admin, s'affichent dans Google Agenda. Elles sont remplacées à chaque changement d'horaires. */
export async function syncPauses(hours: Hours) {
  if (!(await googleConnected())) return;
  const old = await call(`?${new URLSearchParams({ privateExtendedProperty: `${MARK}=pause`, maxResults: "250" })}`);
  if (!old?.ok) throw new Error(`pauses ${old?.status}`);
  for (const e of ((await old.json()) as { items?: GEvent[] }).items ?? []) await call(`/${e.id}`, "DELETE");
  const groupes = new Map<string, number[]>();
  hours.forEach((h, i) => { if (h?.pause) { const k = `${h.pause.from}|${h.pause.to}`; groupes.set(k, [...(groupes.get(k) ?? []), i]); } });
  for (const [k, jours] of groupes) {
    const [from, to] = k.split("|");
    let day = today();
    while (!jours.includes(weekday(day))) day = addDays(day, 1);
    const at = (t: string) => ({ dateTime: `${day}T${t}:00`, timeZone: TZ });
    const res = await call("", "POST", { summary: "Indisponible", description: "Réglé dans l’admin du site, Réglages, Horaires.", start: at(from), end: at(to), recurrence: [`RRULE:FREQ=WEEKLY;BYDAY=${jours.map((j) => RR[j]).join(",")}`], reminders: { useDefault: false }, extendedProperties: { private: { [MARK]: "pause" } } });
    if (!res?.ok) throw new Error(`pause ${res?.status}`);
  }
}

export type Busy = { id: string; title: string; starts_at: string; duration: number; day: boolean; ours: boolean };
type GEvent = { id: string; status: string; summary?: string; transparency?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string }; extendedProperties?: { private?: Record<string, string> } };

/** Lit l'agenda : met à jour nos rendez-vous déplacés, et rend les autres occupations. */
export async function pull(from = addDays(today(), -7), to = addDays(today(), 185)): Promise<Busy[]> {
  if (!canGoogle()) return [];
  try {
    const events: GEvent[] = [];
    let page = "";
    do {
      const res = await call(`?${new URLSearchParams({ timeMin: toInstant(from, "00:00"), timeMax: toInstant(to, "23:59"), singleEvents: "true", showDeleted: "true", maxResults: "2500", ...(page ? { pageToken: page } : {}) })}`);
      if (!res) return [];
      if (!res.ok) throw new Error(`list ${res.status}`);
      const d = (await res.json()) as { items?: GEvent[]; nextPageToken?: string };
      events.push(...(d.items ?? [])); page = d.nextPageToken ?? "";
    } while (page);
    const mine = new Map((await db.list<Appointment>("appointments")).filter((a) => a.google_event_id).map((a) => [a.google_event_id, a]));
    const busy: Busy[] = [];
    for (const e of events) {
      const a = mine.get(e.id);
      if (e.status === "cancelled") {
        if (a && live(a)) await db.update<Appointment>("appointments", { id: a.id, status: "annule", google_event_id: "" });
        continue;
      }
      const s = e.start?.dateTime ?? (e.start?.date && toInstant(e.start.date, "00:00")), f = e.end?.dateTime ?? (e.end?.date && toInstant(e.end.date, "00:00"));
      if (!s || !f) continue;
      const duration = Math.round((Date.parse(f) - Date.parse(s)) / 60_000);
      if (a) {
        const vu = e.extendedProperties?.private?.vu, ici = stamp(s, duration);
        // Annulé sur le site alors que Google ne répondait pas : on retire l'événement maintenant.
        if (a.status === "annule") await push(a.id);
        else if (live(a) && a.starts_at && stamp(a.starts_at, a.duration) !== ici) {
          // Google n'a pas bougé depuis notre dernier envoi : c'est le site qui est en avance.
          if (vu !== ici) await db.update<Appointment>("appointments", { id: a.id, starts_at: new Date(s).toISOString(), duration, reminded_at: null });
          await push(a.id);
        }
      } else if (e.transparency !== "transparent" && !e.extendedProperties?.private?.[MARK]) busy.push({ id: e.id, title: e.summary ?? "Occupé", starts_at: new Date(s).toISOString(), duration, day: Boolean(e.start?.date), ours: Boolean(e.extendedProperties?.private?.[ABSENCE]) });
    }
    return busy;
  } catch (e) { console.error("google pull", e instanceof Error ? e.message : e); return []; }
}
