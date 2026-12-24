import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PGlite } from "@electric-sql/pglite";

/** Vrai tant que les tables ne sont pas installées (DB_READY=1) : l'admin montre alors des données fictives. */
export const DEMO = !(process.env.DB_READY === "1" && process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY && process.env.APP_SECRET);

type Table = "settings" | "admin" | "soins" | "accounts" | "clients" | "appointments" | "invoices" | "expenses" | "events" | "photos";
type Op = "list" | "insert" | "update" | "upsert" | "delete" | "stats";

const store = globalThis as unknown as { sgDemo?: Promise<PGlite> };

async function demoDb() {
  store.sgDemo ??= (async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const { seed } = await import("./demo-seed");
    const db = new PGlite();
    await db.exec(readFileSync(join(process.cwd(), "supabase", "schema.sql"), "utf8"));
    await db.exec("insert into sg.secret values (encode(sha256('demo'), 'hex'))");
    await seed((op, table, data) => run(db, op, table, data));
    return db;
  })();
  return store.sgDemo;
}

const run = async (db: PGlite, op: string, table: string, data: unknown) =>
  (await db.query<{ r: unknown }>("select public.sg_api('demo', $1, $2, $3) as r", [op, table, data])).rows[0].r;

async function api(op: Op, table: Table | "", data: object): Promise<unknown> {
  if (DEMO) return run(await demoDb(), op, table, data);
  const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/sg_api`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: process.env.SUPABASE_PUBLISHABLE_KEY! },
    body: JSON.stringify({ p_secret: process.env.APP_SECRET, p_op: op, p_table: table, p_data: data }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`db ${op} ${table}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

export const db = {
  list: <T>(table: Table, where: Partial<T> = {}) => api("list", table, where) as Promise<T[]>,
  one: async <T>(table: Table, where: Partial<T>) => ((await api("list", table, where)) as T[])[0] ?? null,
  insert: <T>(table: Table, row: Partial<T>) => api("insert", table, row) as Promise<T>,
  update: <T>(table: Table, row: Partial<T> & { id: string }) => api("update", table, row) as Promise<T>,
  upsert: <T>(table: Table, row: Partial<T> & { id: string | number }) => api("upsert", table, row) as Promise<T>,
  remove: (table: Table, id: string) => api("delete", table, { id }) as Promise<number>,
  stats: (days: number) => api("stats", "", { days }) as Promise<Stats>,
};

export type Account = { id: string; email: string; password_hash: string; first_name: string; last_name: string; phone: string; remind_by: "whatsapp" | "email"; wishlist: string[]; cart: string[]; created_at: string };
export type Client = { id: string; account_id: string | null; first_name: string; last_name: string; email: string; phone: string; notes: string; created_at: string };
export type ApptStatus = "demande" | "confirme" | "honore" | "annule" | "absent";
export type Appointment = {
  id: string; client_id: string; account_id: string | null; soins: string[]; starts_at: string | null; duration: number; preference: string;
  status: ApptStatus; note: string; message: string; source: "site" | "scan" | "admin"; reminded_at: string | null; confirmed_at: string | null; seen_at?: string | null; remind_by: "whatsapp" | "email"; google_event_id: string; created_at: string;
};
export type InvoiceLine = { label: string; qty: number; price: number };
export type Invoice = {
  id: string; number: string; client_id: string; appointment_id: string | null; date: string; due: string | null;
  lines: InvoiceLine[]; vat_rate: number; total: number; vat: number; status: "a_payer" | "payee" | "annulee";
  paid_at: string | null; method: string; note: string; created_at: string;
};
export type Expense = { id: string; date: string; supplier: string; category: string; amount: number; vat: number; note: string; created_at: string };
/** Une prestation créée dans l'admin. `soin` : celui que la cure répète. */
export type Fiche = { nom: string; groupe: "cures" | "complets" | "texture" | "cibles"; court: string; texte: string; image: string; cible: string[]; intensif: boolean; seances?: number; soin?: string; archive?: boolean };
export type SoinRow = { id: string; price: number | null; promo: number | null; promo_label: string; complement: number | null; cure: number | null; duration: number | null; visible: boolean; promo_until?: string | null; fiche?: Fiche | null };
type Count = { label: string; n: number };
export type Stats = {
  days: { day: string; visitors: number; views: number; scans: number }[];
  visitors: number; views: number; scans: number; bookings: number;
  prev: { visitors: number; views: number; scans: number; bookings: number };
  top: Partial<Record<"pages" | "refs" | "devices" | "concerns", Count[]>>;
};
