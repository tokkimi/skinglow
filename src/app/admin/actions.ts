"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { soin } from "@/content/soins";
import { adminRow, checkPassword, closeSession, hashPassword, openSession, requireAdmin, sha } from "@/lib/auth";
import { isClear } from "@/lib/agenda";
import { visitUrl } from "@/lib/visit";
import { chf, fullDay, toInstant, today } from "@/lib/dates";
import { db, DEMO, type Account, type Appointment, type ApptStatus, type Client, type Expense, type Invoice, type InvoiceLine, type SoinRow } from "@/lib/db";
import { disconnect, drop, push } from "@/lib/google";
import { canMail, sendMail } from "@/lib/mail";
import { visitLines } from "@/lib/message";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { readSettings, readSoins, refreshPublic, type Settings } from "@/lib/settings";

export type State = { ok?: string; error?: string } | null;
const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const num = (v: unknown) => { const n = Number(String(v ?? "").replace(",", ".").replace(/['’\s]/g, "")); return String(v ?? "").trim() === "" || !Number.isFinite(n) ? null : n; };
const cents = (n: number) => Math.round(n * 100) / 100;
const done = () => revalidatePath("/admin", "layout");

/* Connexion */
export async function login(_: State, f: FormData): Promise<State> {
  const ip = clientIp({ headers: await headers() } as Request);
  if (!rateLimit(`login:${ip}`, 8, 900_000)) return { error: "Trop d’essais. Réessayez dans un quart d’heure." };
  const row = await adminRow();
  if (!row?.password_hash || !checkPassword(String(f.get("password") ?? ""), row.password_hash)) return { error: "Mot de passe incorrect." };
  await openSession(row.password_hash);
  redirect("/admin");
}
export async function activate(_: State, f: FormData): Promise<State> {
  const ip = clientIp({ headers: await headers() } as Request);
  if (!rateLimit(`activate:${ip}`, 8, 900_000)) return { error: "Trop d’essais. Réessayez dans un quart d’heure." };
  const row = await adminRow();
  if (!row?.activation_hash || row.activation_hash !== sha(str(f, "code"))) return { error: "Ce lien d’activation n’est plus valable." };
  const p = String(f.get("password") ?? "");
  if (p.length < 10) return { error: "Choisissez au moins 10 caractères." };
  if (p !== f.get("again")) return { error: "Les deux mots de passe ne sont pas identiques." };
  const hash = hashPassword(p);
  await db.update("admin", { id: "1", password_hash: hash, activation_hash: null } as never);
  await openSession(hash);
  redirect("/admin");
}
export async function changePassword(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  if (DEMO) return { error: "Indisponible en démonstration." };
  const row = await adminRow();
  if (!row?.password_hash || !checkPassword(String(f.get("current") ?? ""), row.password_hash)) return { error: "Le mot de passe actuel est incorrect." };
  const p = String(f.get("password") ?? "");
  if (p.length < 10) return { error: "Choisissez au moins 10 caractères." };
  const hash = hashPassword(p);
  await db.update("admin", { id: "1", password_hash: hash } as never);
  await openSession(hash);
  return { ok: "Mot de passe changé." };
}
export async function logout() { await closeSession(); redirect("/admin/connexion"); }

/* Clientes */
export async function saveClient(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const row = { first_name: str(f, "first_name", 60), last_name: str(f, "last_name", 60), email: str(f, "email", 120).toLowerCase(), phone: str(f, "phone", 30), notes: str(f, "notes", 4000) };
  if (!row.first_name && !row.last_name) return { error: "Indiquez un prénom ou un nom." };
  const id = str(f, "id");
  if (id) { await db.update<Client>("clients", { id, ...row }); done(); return { ok: "Fiche enregistrée." }; }
  const c = await db.insert<Client>("clients", row);
  done();
  redirect(`/admin/clientes/${c.id}`);
}
export async function deleteClient(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = str(f, "id");
  if ((await db.list<Invoice>("invoices", { client_id: id })).length) return { error: "Cette cliente a des factures, que la loi demande de garder dix ans. Videz plutôt ses coordonnées et ses notes." };
  for (const a of await db.list<Appointment>("appointments", { client_id: id })) await drop(a.google_event_id);
  await db.remove("clients", id);
  done();
  redirect("/admin/clientes");
}

/** Rattache la fiche et ses rendez-vous au compte créé avec le même e-mail. */
export async function linkAccount(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const c = await db.one<Client>("clients", { id: str(f, "id") });
  const acc = c?.email ? await db.one<Account>("accounts", { email: c.email }) : null;
  if (!c || !acc) return { error: "Aucun compte n’existe avec cet e-mail." };
  await db.update<Client>("clients", { id: c.id, account_id: acc.id });
  for (const a of await db.list<Appointment>("appointments", { client_id: c.id })) await db.update<Appointment>("appointments", { id: a.id, account_id: acc.id });
  done();
  return { ok: "Ses rendez-vous apparaissent maintenant dans son espace." };
}
/** Mot de passe oublié : un nouveau est créé et affiché une seule fois. */
export async function resetAccount(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  if (DEMO) return { error: "Indisponible en démonstration." };
  const c = await db.one<Client>("clients", { id: str(f, "id") });
  if (!c?.account_id) return { error: "Cette cliente n’a pas de compte relié." };
  const p = randomBytes(8).toString("base64url");
  await db.update<Account>("accounts", { id: c.account_id, password_hash: hashPassword(p) });
  return { ok: `Nouveau mot de passe à lui transmettre : ${p}` };
}

/* Rendez-vous */
export async function saveAppointment(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = str(f, "id"), day = str(f, "day", 10), time = str(f, "time", 5), soins = f.getAll("soins").map(String).filter((x) => soin(x));
  if (!soins.length) return { error: "Choisissez au moins un soin." };
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !/^\d\d:\d\d$/.test(time)) return { error: "Indiquez le jour et l’heure." };
  let client_id = str(f, "client_id");
  if (!client_id) {
    const first_name = str(f, "first_name", 60), last_name = str(f, "last_name", 60);
    if (!first_name && !last_name) return { error: "Choisissez une cliente ou indiquez un nom." };
    client_id = (await db.insert<Client>("clients", { first_name, last_name, email: str(f, "email", 120).toLowerCase(), phone: str(f, "phone", 30) })).id;
  }
  const status = (["demande", "confirme", "honore", "annule", "absent"].find((s) => s === f.get("status")) ?? "confirme") as ApptStatus;
  const account_id = (await db.one<Client>("clients", { id: client_id }))?.account_id ?? null;
  const row = { client_id, soins, starts_at: toInstant(day, time), duration: num(f.get("duration")) ?? 60, note: str(f, "note", 2000), status, preference: "", seen_at: new Date().toISOString(), remind_by: (f.get("remind_by") === "email" ? "email" : "whatsapp") as Appointment["remind_by"] };
  let saved = id;
  if (id) {
    const before = await db.one<Appointment>("appointments", { id });
    await db.update<Appointment>("appointments", { id, ...row, ...(before && before.starts_at && Date.parse(before.starts_at) !== Date.parse(row.starts_at) ? { reminded_at: null } : {}) });
  } else saved = (await db.insert<Appointment>("appointments", { ...row, account_id, source: "admin" })).id;
  await push(saved);
  done();
  return { ok: "Rendez-vous enregistré." };
}
export async function setStatus(id: string, status: ApptStatus, quiet = false) {
  await requireAdmin();
  await db.update<Appointment>("appointments", { id, status, seen_at: new Date().toISOString(), ...(status === "annule" ? { preference: "" } : {}) });
  await push(id);
  // « quiet » : la fenêtre ouverte se rafraîchit elle-même en se fermant.
  if (!quiet) done();
}
/** Propose un autre horaire : l'ancien reste valable tant que la cliente n'a pas répondu. */
export async function propose(id: string, day: string, time: string): Promise<{ at?: string; error?: string }> {
  await requireAdmin();
  const a = await db.one<Appointment>("appointments", { id });
  if (!a?.starts_at || !/^\d{4}-\d\d-\d\d$/.test(day) || !/^\d\d:\d\d$/.test(time)) return { error: "Indiquez le jour et l’heure." };
  const at = toInstant(day, time);
  if (Date.parse(at) < Date.now()) return { error: "Choisissez un horaire à venir." };
  if (Date.parse(at) === Date.parse(a.starts_at)) return { error: "C’est déjà l’horaire de ce rendez-vous." };
  if (!(await isClear(at, a.duration, id))) return { error: "Vous avez déjà un rendez-vous à cette heure-là." };
  await db.update<Appointment>("appointments", { id, preference: `propose|${at}`, seen_at: new Date().toISOString() });
  return { at };
}
export async function withdraw(id: string) { await requireAdmin(); await db.update<Appointment>("appointments", { id, preference: "" }); done(); }
/** Lien personnel que la cliente ouvre pour répondre, déplacer ou annuler. */
export async function visitLink(id: string) { await requireAdmin(); return visitUrl(id); }
/** La gérante a vu les nouveaux rendez-vous. */
export async function markSeen(ids: string[]) {
  await requireAdmin();
  for (const id of ids.slice(0, 100)) await db.update<Appointment>("appointments", { id, seen_at: new Date().toISOString() });
  done();
}
export async function disconnectGoogle() { await requireAdmin(); await disconnect(); done(); }
/** Envoie l'e-mail relu à l'écran, ou note seulement le rappel fait depuis la messagerie. */
export async function notify(id: string, kind: "confirme" | "rappel" | "propose" | "annule", mail: { subject: string; text: string } | null): Promise<State> {
  await requireAdmin();
  const a = await db.one<Appointment>("appointments", { id });
  const c = a && (await db.one<Client>("clients", { id: a.client_id }));
  if (!a || !c) return { error: "Rendez-vous introuvable." };
  if (mail) {
    if (!canMail() || !c.email) return { error: "L’envoi d’e-mails n’est pas encore branché." };
    try { await sendMail(c.email, mail.subject.slice(0, 200), mail.text.slice(0, 5000), (await readSettings()).email || undefined, { details: visitLines(a, kind) }); } catch (e) { console.error(e); return { error: "L’e-mail n’est pas parti. Réessayez dans un instant." }; }
  }
  if (kind === "rappel" || kind === "confirme") await db.update<Appointment>("appointments", { id, [kind === "rappel" ? "reminded_at" : "confirmed_at"]: new Date().toISOString() });
  done();
  return { ok: mail ? `E-mail envoyé à ${c.email}.` : "C’est noté." };
}

/* Comptabilité */
export async function createInvoice(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const s = await readSettings();
  const labels = f.getAll("label"), qtys = f.getAll("qty"), prices = f.getAll("price");
  const lines: InvoiceLine[] = labels.map((l, i) => ({ label: String(l).trim().slice(0, 200), qty: num(qtys[i]) ?? 1, price: cents(num(prices[i]) ?? 0) })).filter((l) => l.label);
  const client_id = str(f, "client_id"), date = str(f, "date", 10) || today();
  if (!client_id) return { error: "Choisissez une cliente." };
  if (!lines.length) return { error: "Ajoutez au moins une ligne." };
  const total = cents(lines.reduce((n, l) => n + l.qty * l.price, 0));
  const paid = f.get("paid") === "on";
  const inv = await db.insert<Invoice>("invoices", {
    client_id, appointment_id: str(f, "appointment_id") || null, date, due: str(f, "due", 10) || null, lines, total, vat_rate: s.vat_rate,
    // Prix TVA comprise : la part de TVA est extraite du total.
    vat: cents(total - total / (1 + s.vat_rate / 100)), note: str(f, "note", 1000),
    status: paid ? "payee" : "a_payer", paid_at: paid ? date : null, method: paid ? str(f, "method", 30) : "",
  });
  done();
  redirect(`/admin/comptabilite/factures/${inv.id}`);
}
/** La facture part directement chez la cliente, mise en page dans l'e-mail. */
export async function mailInvoice(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const i = await db.one<Invoice>("invoices", { id: str(f, "id") }), c = i && (await db.one<Client>("clients", { id: i.client_id })), s = await readSettings();
  if (!i || i.status === "annulee" || !c) return { error: "Facture introuvable." };
  if (!c.email) return { error: "Cette cliente n’a pas d’adresse e-mail." };
  if (!canMail()) return { error: "L’envoi d’e-mails n’est pas encore branché." };
  const paid = i.status === "payee";
  const text = [`Bonjour ${c.first_name},`, paid ? `Merci pour votre visite. Voici votre facture, réglée le ${fullDay(i.paid_at!)}${i.method ? ` (${i.method.toLowerCase()})` : ""}.` : `Voici votre facture${i.due ? `, à régler avant le ${fullDay(i.due)}` : ""}.${s.iban ? `\nRèglement par virement : ${s.iban}` : ""}`, i.note, "À bientôt,\nSkin Glow Geneva"].filter(Boolean).join("\n\n");
  const details: [string, string][] = [["Date", fullDay(i.date)], ["Cliente", `${c.first_name} ${c.last_name}`.trim()], ...(s.legal_name ? [["Émise par", s.legal_name] as [string, string]] : []), ...(s.ide ? [["IDE", s.ide] as [string, string]] : [])];
  const pied: [string, string][] = [["Total", chf(Number(i.total))], ...(Number(i.vat) > 0 ? [[`Dont TVA ${Number(i.vat_rate)} %`, `${Number(i.vat).toFixed(2)} CHF`] as [string, string]] : [])];
  try { await sendMail(c.email, `Votre facture ${i.number}`, text, s.email || undefined, { titre: `Facture ${i.number}`, details, facture: { lignes: i.lines, pied } }); } catch (e) { console.error(e); return { error: "L’e-mail n’est pas parti. Réessayez dans un instant." }; }
  return { ok: `Facture envoyée à ${c.email}.` };
}
export async function payInvoice(f: FormData) {
  await requireAdmin();
  await db.update<Invoice>("invoices", { id: str(f, "id"), status: "payee", paid_at: str(f, "paid_at", 10) || today(), method: str(f, "method", 30) });
  done();
}
export async function voidInvoice(f: FormData) {
  await requireAdmin();
  await db.update<Invoice>("invoices", { id: str(f, "id"), status: "annulee", paid_at: null, method: "" });
  done();
}
export async function saveExpense(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const amount = num(f.get("amount"));
  if (!amount || amount < 0) return { error: "Indiquez un montant." };
  await db.insert<Expense>("expenses", { date: str(f, "date", 10) || today(), supplier: str(f, "supplier"), category: str(f, "category", 40) || "Autre", amount: cents(amount), vat: cents(num(f.get("vat")) ?? 0), note: str(f, "note", 1000) });
  done();
  return { ok: "Dépense ajoutée." };
}
export async function deleteExpense(f: FormData) { await requireAdmin(); await db.remove("expenses", str(f, "id")); done(); }

/* Soins et réglages */
export async function saveSoin(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = str(f, "id");
  if (!(await readSoins()).some((s) => s.id === id)) return { error: "Soin inconnu." };
  const price = num(f.get("price")), promo = num(f.get("promo"));
  if (promo != null && (price == null || promo >= price)) return { error: "Le prix promo doit être plus bas que le prix." };
  await db.upsert<SoinRow>("soins", { id, price, promo, promo_label: str(f, "promo_label", 40), duration: num(f.get("duration")), visible: f.get("visible") === "on" });
  refreshPublic(); done();
  return { ok: "Enregistré." };
}
export async function saveSettings(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const old = await readSettings();
  const has = (k: string) => f.has(k);
  const next: Settings = { ...old };
  for (const k of ["phone", "email", "street", "zip", "city", "legal_name", "ide", "iban", "reminder_subject", "confirm_subject"] as const) if (has(k)) next[k] = str(f, k);
  if (has("instagram")) next.instagram = str(f, "instagram").replace(/^@|.*instagram\.com\/|\/$/g, "");
  if (has("reminder")) { next.reminder = str(f, "reminder", 4000); next.confirm = str(f, "confirm", 4000); next.auto_reminders = f.get("auto_reminders") === "on"; }
  if (has("vat_rate")) next.vat_rate = num(f.get("vat_rate")) ?? 0;
  if (has("slot")) {
    next.slot = [15, 30, 45, 60].find((n) => n === num(f.get("slot"))) ?? 30;
    next.hours = Array.from({ length: 7 }, (_, i) => { const from = str(f, `from${i}`, 5), to = str(f, `to${i}`, 5); return f.get(`open${i}`) === "on" && from && to && from < to ? { from, to } : null; });
  }
  let note = "";
  if (has("street") && (next.street !== old.street || next.zip !== old.zip || next.city !== old.city)) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ch&q=${encodeURIComponent(`${next.street}, ${next.zip} ${next.city}`)}`, { headers: { "User-Agent": "skinglow-geneva-site/1.0" }, signal: AbortSignal.timeout(8000) });
      const [p] = (await r.json()) as { lat: string; lon: string }[];
      if (p) { next.lat = Number(p.lat); next.lng = Number(p.lon); } else note = " L’adresse n’a pas été trouvée sur le plan, vérifiez-la.";
    } catch { note = " Le plan n’a pas pu être repositionné, réessayez plus tard."; }
  }
  await db.upsert("settings", { id: 1, data: next } as never);
  refreshPublic(); done();
  return { ok: `Enregistré.${note}` };
}
