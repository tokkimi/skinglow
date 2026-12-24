import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { noms } from "@/content/soins";
import { readSoins } from "./settings";
import { addDays, toInstant, today } from "./dates";
import { db, DEMO, type Appointment, type Client } from "./db";

/**
 * Google Agenda, dans les deux sens. Le site écrit les rendez-vous confirmés
 * dans l'agenda du cabinet, et lit ce qui y est déjà pour bloquer les créneaux
 * et suivre un rendez-vous déplacé ou supprimé côté Google.
 */
const API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const MARK = "skinglow";
export const canGoogle = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && !DEMO);

const key = () => createHash("sha256").update(`google|${process.env.APP_SECRET}`).digest();
const seal = (v: string) => { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv); const b = Buffer.concat([c.update(v, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString("base64"); };
const open = (v: string) => { const b = Buffer.from(v, "base64"), d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); };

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

/** Reporte un rendez-vous dans l'agenda. Une panne de Google ne bloque jamais l'admin. */
export async function push(id: string) {
  if (!canGoogle()) return;
  try {
    const a = await db.one<Appointment>("appointments", { id });
    if (!a) return;
    const keep = a.starts_at && ["confirme", "honore", "absent"].includes(a.status);
    if (!keep) {
      if (a.google_event_id) { await call(`/${a.google_event_id}`, "DELETE"); await db.update<Appointment>("appointments", { id, google_event_id: "" }); }
      return;
    }
    const c = await db.one<Client>("clients", { id: a.client_id });
    await readSoins(); // pour les noms des prestations ajoutées
    const event = {
      summary: `${c?.first_name ?? ""} ${c?.last_name ?? ""}, ${noms(a.soins)}`.trim(),
      description: [c?.phone, c?.email, a.note].filter(Boolean).join("\n"),
      start: { dateTime: new Date(a.starts_at!).toISOString() }, end: { dateTime: new Date(Date.parse(a.starts_at!) + a.duration * 60_000).toISOString() },
      extendedProperties: { private: { [MARK]: id } },
    };
    let res = await call(a.google_event_id ? `/${a.google_event_id}` : "", a.google_event_id ? "PATCH" : "POST", event);
    if (res && (res.status === 404 || res.status === 410)) res = await call("", "POST", event);
    if (!res) return;
    if (!res.ok) throw new Error(`event ${res.status}`);
    const saved = (await res.json()) as { id: string };
    if (saved.id !== a.google_event_id) await db.update<Appointment>("appointments", { id, google_event_id: saved.id });
  } catch (e) { console.error("google push", e instanceof Error ? e.message : e); }
}
/** À appeler avant d'effacer un rendez-vous ou une fiche. */
export const drop = async (eventId: string) => { if (eventId && canGoogle()) await call(`/${eventId}`, "DELETE").catch(() => null); };

export type Busy = { id: string; title: string; starts_at: string; duration: number };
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
        if (a?.status === "confirme") await db.update<Appointment>("appointments", { id: a.id, status: "annule", google_event_id: "" });
        continue;
      }
      const s = e.start?.dateTime ?? (e.start?.date && toInstant(e.start.date, "00:00")), f = e.end?.dateTime ?? (e.end?.date && toInstant(e.end.date, "00:00"));
      if (!s || !f) continue;
      const duration = Math.round((Date.parse(f) - Date.parse(s)) / 60_000);
      if (a) {
        if (a.status === "confirme" && (Date.parse(a.starts_at!) !== Date.parse(s) || a.duration !== duration)) await db.update<Appointment>("appointments", { id: a.id, starts_at: new Date(s).toISOString(), duration, reminded_at: null });
      } else if (e.transparency !== "transparent" && !e.extendedProperties?.private?.[MARK]) busy.push({ id: e.id, title: e.summary ?? "Occupé", starts_at: new Date(s).toISOString(), duration });
    }
    return busy;
  } catch (e) { console.error("google pull", e instanceof Error ? e.message : e); return []; }
}
