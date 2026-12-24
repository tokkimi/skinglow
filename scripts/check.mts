/** Vérifie le schéma, la porte sg_api, les créneaux et les recommandations. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { dayOf, timeOf, toInstant } from "../src/lib/dates";
import { cureConseillee, recommend } from "../src/lib/recommend";
import { buildAnalysis, MODULES } from "../src/lib/skin/engine";
import { openDays } from "../src/lib/slots";
import { bascule, seSuffit, SOINS } from "../src/content/soins";
import { compte } from "../src/lib/tarifs";

const db = new PGlite();
const schema = readFileSync("supabase/schema.sql", "utf8");
await db.exec("create role anon");
await db.exec(schema);
await db.exec(schema); // rejouable
await db.exec("insert into sg.secret values (encode(sha256('s'), 'hex'))");
const call = async (op: string, table = "", data: object = {}, secret = "s") => (await db.query<{ r: never }>("select public.sg_api($1,$2,$3,$4) as r", [secret, op, table, data])).rows[0].r as never;

await db.exec("set role anon");
await assert.rejects(call("list", "clients", {}, "faux"), /forbidden/);
await assert.rejects(call("list", "secret"), /unknown table/);
await assert.rejects(db.query("select * from sg.clients"), /permission denied/);
const c: { id: string } = await call("insert", "clients", { first_name: "A'); drop table sg.clients;--", email: "a@b.ch", inconnu: 1 });
const a: { id: string; status: string; soins: string[] } = await call("insert", "appointments", { client_id: c.id, soins: ["hydraskin"], starts_at: toInstant("2027-07-01", "10:00") });
assert.equal(a.status, "demande"); assert.deepEqual(a.soins, ["hydraskin"]);
const up: { status: string; soins: string[] } = await call("update", "appointments", { id: a.id, status: "confirme" });
assert.equal(up.status, "confirme"); assert.deepEqual(up.soins, ["hydraskin"]);
const i1: { number: string } = await call("insert", "invoices", { client_id: c.id, date: "2026-12-30", lines: [{ label: "x", qty: 1, price: 150 }], total: 150 });
const i2: { number: string } = await call("insert", "invoices", { client_id: c.id, date: "2026-12-31", total: 1 });
const i3: { number: string } = await call("insert", "invoices", { client_id: c.id, date: "2027-01-02", total: 1 });
assert.deepEqual([i1.number, i2.number, i3.number], ["2026-001", "2026-002", "2027-001"]);
await assert.rejects(call("delete", "clients", { id: c.id }), /foreign key/); // factures protégées
await call("upsert", "soins", { id: "hydraskin", price: 120, promo: null });
await call("upsert", "soins", { id: "hydraskin", price: 130 });
const [s]: { price: number }[] = await call("list", "soins", { id: "hydraskin" }); assert.equal(s.price, 130);
await call("upsert", "settings", { id: 1, data: { city: "X" } });
const acc: { id: string } = await call("insert", "accounts", { email: "x@y.ch", password_hash: "h" });
await assert.rejects(call("insert", "accounts", { email: "x@y.ch", password_hash: "h" }), /unique/);
await call("update", "appointments", { id: a.id, account_id: acc.id });
assert.equal(((await call("list", "appointments", { account_id: acc.id })) as unknown[]).length, 1);
await call("update", "accounts", { id: acc.id, wishlist: ["hydraskin"] });
await call("delete", "accounts", { id: acc.id });
const [kept]: { account_id: null }[] = await call("list", "appointments", { id: a.id }); assert.equal(kept.account_id, null);
const st: { visitors: number; days: unknown[] } = await call("stats", "", { days: 7 }); assert.equal(st.visitors, 0); assert.equal(st.days.length, 7);

for (const d of ["2026-01-15", "2026-07-15", "2027-03-28"]) { const t = toInstant(d, "09:30"); assert.equal(dayOf(t), d); assert.equal(timeOf(t), "09:30"); }
const all = Array(7).fill({ from: "09:00", to: "12:00" });
const free = openDays(all, 30, 60, []); assert.deepEqual(free[0].slots, ["09:00", "09:30", "10:00", "10:30", "11:00"]);
const busy = openDays(all, 30, 60, [{ starts_at: toInstant(free[0].day, "10:00"), duration: 60 }]); assert.deepEqual(busy[0].slots, ["09:00", "11:00"]);

const conge = openDays(all, 30, 60, [{ starts_at: toInstant(free[1].day, "00:00"), duration: 3 * 1440 }]); // trois jours entiers
assert.deepEqual(conge.slice(0, 5).map((d) => d.slots.length), [5, 0, 0, 0, 5]);
const nuit = openDays(all, 30, 60, [{ starts_at: toInstant(free[1].day, "11:00"), duration: 23 * 60 + 30 }]); assert.deepEqual([nuit[1].slots, nuit[2].slots], [["09:00", "09:30", "10:00"], ["10:30", "11:00"]]);
// Pause : rien ne déborde dessus, on reprend à la minute dite, et le dernier soin finit pile à l'heure.
const pause = Array(7).fill({ from: "09:00", to: "19:00", pause: { from: "10:30", to: "14:15" } });
const j60 = openDays(pause, 30, 60, [])[0].slots; assert.deepEqual([j60.slice(0, 3), j60.at(-2), j60.at(-1)], [["09:00", "09:30", "14:15"], "17:45", "18:00"]);
assert.deepEqual(openDays(pause, 30, 90, [])[0].slots.slice(0, 2), ["09:00", "14:15"]); assert.equal(openDays(pause, 30, 90, [])[0].slots.at(-1), "17:30"); assert.equal(openDays(pause, 30, 120, [])[0].slots[0], "14:15");

const scan = (o: Partial<Record<(typeof MODULES)[number], number>>, referral?: string) => recommend(buildAnalysis(MODULES.map((id) => ({ id, score: o[id] ?? 1, confidence: 0.8, observable: true })), { referral }), SOINS);
const cure = (o: Parameters<typeof scan>[0], r?: string) => cureConseillee(scan(o, r), SOINS)?.cure.id ?? null;
assert.equal(scan({ spots: 6 }).soins[0].soin.id, "biorepeel");
assert.equal(scan({ acneScars: 6, wrinkles: 6 }).soins[0].soin.id, "microneedling");
assert.ok(scan({ redness: 8, spots: 6, radiance: 5 }).soins.every((x) => !x.soin.intensif));
assert.equal(scan({ spots: 6 }, "avis").soins.length, 0);
assert.equal(scan({}).soins[0].soin.id, "hydraskin");
// Cures : une priorité ou deux points que le même soin travaille ; jamais sur peau réactive ni avec un avis médical.
assert.equal(cure({ acneScars: 8 }), "cure-microneedling"); assert.equal(cure({ spots: 8 }), "cure-biorepeel"); assert.equal(cure({ acneScars: 5, wrinkles: 5 }), "cure-microneedling");
assert.equal(cure({ spots: 4 }), null); assert.equal(cure({}), null); assert.equal(cure({ spots: 8, redness: 8 }), null); assert.equal(cure({ spots: 8 }, "avis"), null);
assert.deepEqual(bascule(["biorepeel", "hydralips"], "cure-biorepeel", SOINS), ["hydralips", "cure-biorepeel"]); assert.deepEqual(bascule(["cure-biorepeel"], "biorepeel", SOINS), ["biorepeel"]);
// Tarifs : complément, promo, soin sans prix.
const T = { hydra: { price: 100, promo: null }, derma: { price: 60, promo: null, complement: 30 }, lips: { price: 50, promo: null, complement: 30 }, korean: { price: 180, promo: 150 }, vide: { price: null, promo: null } };
assert.equal(compte([T.derma]).total, 60); assert.equal(compte([T.hydra, T.derma, T.lips]).total, 160); assert.equal(compte([T.lips, T.derma]).total, 90);
assert.deepEqual([compte([T.korean, T.lips]).total, compte([T.korean, T.lips]).economie], [180, 50]); assert.equal(compte([T.hydra, T.vide]).total, 100); assert.equal(compte([T.vide]).sans.length, 1);
assert.ok(seSuffit(["cure-microneedling", "hydraskin"]) && !seSuffit(["cure-microneedling"]) && !seSuffit(["cure-biorepeel", "hydralips"]));
for (const m of ["dryness", "blackheads", "darkCircles"] as const) console.log(m, scan({ [m]: 6 }).soins.map((x) => x.soin.nom));
console.log("Tout est bon.");
process.exit(0);
