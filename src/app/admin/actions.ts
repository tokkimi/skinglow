"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connu, GROUPES, noms } from "@/content/soins";
import { METHODS } from "@/components/admin/lists";
import { adminRow, checkPassword, closeSession, hashPassword, openSession, requireAdmin, sha } from "@/lib/auth";
import { isClear } from "@/lib/agenda";
import { visitUrl } from "@/lib/visit";
import { toInstant, today } from "@/lib/dates";
import { db, DEMO, type Account, type Appointment, type ApptStatus, type Client, type Expense, type Fiche, type Invoice, type InvoiceLine, type SoinRow } from "@/lib/db";
import { block, disconnect, drop, push, pushAll, syncPauses, unblock } from "@/lib/google";
import { canMail, sendMail } from "@/lib/mail";
import { visitLines } from "@/lib/message";
import { docUrl, sendDoc } from "@/lib/doc";
import { tarifs } from "@/lib/tarifs";
import { whatsappDoc } from "@/lib/mails";
import { brancher, debrancher, essai } from "@/lib/whatsapp";
import { notifyFromAdmin } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { MODULES } from "@/lib/skin/engine";
import { readSettings, readSoins, refreshPublic, type Settings } from "@/lib/settings";

export type State = { ok?: string; error?: string } | null;
const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const num = (v: unknown) => { const n = Number(String(v ?? "").replace(",", ".").replace(/['’\s]/g, "")); return String(v ?? "").trim() === "" || !Number.isFinite(n) ? null : n; };
const cents = (n: number) => Math.round(n * 100) / 100;
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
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
  if (id) { await db.update<Client>("clients", { id, ...row }); await pushAll((a) => a.client_id === id); done(); return { ok: "Fiche enregistrée." }; }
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
  await readSoins(); // pour reconnaître les prestations ajoutées
  const id = str(f, "id"), day = str(f, "day", 10), time = str(f, "time", 5), soins = f.getAll("soins").map(String).filter((x) => connu(x));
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
  const row = { client_id, soins, starts_at: toInstant(day, time), duration: num(f.get("duration")) ?? 60, note: str(f, "note", 2000), status, preference: "", seen_at: new Date().toISOString(), remind_by: f.get("remind_by") === "whatsapp" ? "whatsapp" as const : "email" as const };
  let saved = id, prevenue: string | null = null, rate = false;
  if (id) {
    const before = await db.one<Appointment>("appointments", { id });
    await db.update<Appointment>("appointments", { id, ...row, ...(before && before.starts_at && Date.parse(before.starts_at) !== Date.parse(row.starts_at) ? { reminded_at: null } : {}) });
    if (before) try { prevenue = await notifyFromAdmin(before, { ...before, ...row }); } catch (e) { console.error("notification", e); rate = true; }
  } else saved = (await db.insert<Appointment>("appointments", { ...row, account_id, source: "admin" })).id;
  await push(saved);
  done();
  return { ok: rate ? "Rendez-vous enregistré, mais l’e-mail à la cliente n’est pas parti." : prevenue ? `Enregistré, e-mail envoyé à ${prevenue}.` : "Rendez-vous enregistré." };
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
/** Congé ou absence : bloque les créneaux du site et s'affiche dans Google Agenda. */
export async function blockTime(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const day = str(f, "day", 10), until = str(f, "until", 10) || day, all = f.get("all") === "1", from = str(f, "from", 5), to = str(f, "to", 5);
  if (![day, until].every((d) => /^\d{4}-\d\d-\d\d$/.test(d))) return { error: "Indiquez le jour." };
  if (until < day) return { error: "Le dernier jour est avant le premier." };
  if (!all && ![from, to].every((t) => /^\d\d:\d\d$/.test(t))) return { error: "Indiquez les heures." };
  if (!all && toInstant(until, to) <= toInstant(day, from)) return { error: "La fin est avant le début." };
  try { await block(str(f, "title", 80) || "Absence", { day, time: all ? undefined : from }, { day: until, time: all ? undefined : to }); } catch (e) { console.error(e); return { error: "Google Agenda n’a pas répondu. Réessayez dans un instant." }; }
  done();
  return { ok: "C’est bloqué." };
}
export async function unblockTime(f: FormData) { await requireAdmin(); try { await unblock(str(f, "id", 200)); } catch (e) { console.error(e); } done(); }
/** La clé n'est jamais renvoyée au navigateur ni écrite dans les journaux. */
export async function connectWhatsapp(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const cle = str(f, "cle", 200).trim();
  if (!/^[\w-]{16,200}$/.test(cle)) return { error: "Cette clé n’est pas complète. Copiez-la à nouveau depuis YCloud." };
  try { const n = await brancher(cle); done(); return { ok: `Le ${n} est branché.` }; }
  catch (e) {
    const m = e instanceof Error ? e.message : "";
    console.error("whatsapp", m);
    return { error: m === "aucun" ? "La clé fonctionne, mais aucun numéro WhatsApp n’est encore connecté dans YCloud. Scannez d’abord le QR code." : m === "numero" ? "Aucun numéro de ce compte YCloud ne correspond au téléphone du cabinet." : /^ycloud 40[13]/.test(m) ? "YCloud refuse cette clé. Créez-en une nouvelle et réessayez." : "Le branchement n’a pas abouti. Réessayez dans un instant." };
  }
}
export async function disconnectWhatsapp() { await requireAdmin(); await debrancher(); done(); }
export async function testWhatsapp(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const phone = str(f, "phone", 21);
  if (!/^[+\d][\d\s().-]{7,20}$/.test(phone)) return { error: "Vérifiez le numéro." };
  try { await essai(phone); return { ok: "Essai envoyé." }; } catch (e) { console.error("whatsapp", e instanceof Error ? e.message : e); return { error: "L’essai n’est pas parti. Vérifiez le numéro et le crédit de votre compte YCloud." }; }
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
/** La facture ou le reçu part directement chez la cliente, avec le PDF en pièce jointe. */
export async function mailInvoice(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  if (!canMail()) return { error: "L’envoi d’e-mails n’est pas encore branché." };
  const doc = f.get("doc") === "recu" ? "recu" : "facture";
  try {
    const to = await sendDoc(doc, str(f, "id"));
    return to ? { ok: `${doc === "recu" ? "Reçu envoyé" : "Facture envoyée"} à ${to}.` } : { error: "Document introuvable, ou cliente sans adresse e-mail." };
  } catch (e) { console.error(e); return { error: "L’e-mail n’est pas parti. Réessayez dans un instant." }; }
}
/** Ce qu'il faut pour envoyer un document : liens PDF et message WhatsApp prêts. */
export type DocReady = { id: string; number: string; total: number; paid_at: string | null; method: string; url: string; message: string };
export type Receipt = { ready?: DocReady; due?: { id: string; number: string; total: number }; amount: string; today: string; error?: string };
const ready = (i: Invoice, c: Client): DocReady => ({ id: i.id, number: i.number, total: Number(i.total), paid_at: i.paid_at, method: i.method, url: docUrl("recu", i.id), message: whatsappDoc("recu", c, docUrl("recu", i.id)) });
/** Le reçu d'un rendez-vous : déjà prêt, facture à régler, ou paiement à noter. */
export async function receipt(id: string): Promise<Receipt> {
  await requireAdmin();
  const a = await db.one<Appointment>("appointments", { id }), c = a && (await db.one<Client>("clients", { id: a.client_id }));
  if (!a || !c) return { amount: "", today: today(), error: "Rendez-vous introuvable." };
  const all = (await db.list<Invoice>("invoices", { appointment_id: id })).filter((i) => i.status !== "annulee"), paid = all.find((i) => i.status === "payee"), due = all.find((i) => i.status === "a_payer");
  const carte = await readSoins(), prix = tarifs(a.soins.map((x) => carte.find((y) => y.id === x) ?? { price: null, promo: null }));
  return { ...(paid ? { ready: ready(paid, c) } : due ? { due: { id: due.id, number: due.number, total: Number(due.total) } } : {}), amount: prix.every((x) => x != null) ? String(cents(prix.reduce((t: number, x) => t + Number(x), 0))) : "", today: today() };
}
/** Note le paiement d'un rendez-vous et prépare son reçu. Une facture existante est réutilisée, jamais doublée. */
export async function payVisit(id: string, input: { amount: string; method: string; paid_at: string }): Promise<Receipt> {
  await requireAdmin();
  const now = await receipt(id);
  if (now.ready || now.error) return now;
  const paid_at = /^\d{4}-\d\d-\d\d$/.test(input.paid_at) ? input.paid_at : today(), method = METHODS.find((m) => m === input.method) ?? "";
  if (now.due) await db.update<Invoice>("invoices", { id: now.due.id, status: "payee", paid_at, method });
  else {
    const total = cents(num(input.amount) ?? 0);
    if (total <= 0) return { ...now, error: "Indiquez le montant payé." };
    const a = (await db.one<Appointment>("appointments", { id }))!, s = await readSettings(), carte = await readSoins();
    const prix = tarifs(a.soins.map((x) => carte.find((z) => z.id === x) ?? { price: null, promo: null })).map((p) => p ?? 0);
    // Le détail par soin n'est repris que s'il tombe juste ; sinon une seule ligne au montant payé.
    const lines: InvoiceLine[] = prix.every((p) => p > 0) && cents(prix.reduce((t, p) => t + p, 0)) === total ? a.soins.map((x, k) => ({ label: noms([x]), qty: 1, price: prix[k] })) : [{ label: noms(a.soins), qty: 1, price: total }];
    await db.insert<Invoice>("invoices", { client_id: a.client_id, appointment_id: id, date: paid_at, due: null, lines, total, vat_rate: s.vat_rate, vat: cents(total - total / (1 + s.vat_rate / 100)), note: "", status: "payee", paid_at, method });
  }
  done();
  return receipt(id);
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
  if (!(await readSoins()).some((s) => s.id === id && !s.zones) || (id.startsWith("cure-") && !(await db.one<SoinRow>("soins", { id }))?.fiche)) return { error: "Soin inconnu." };
  const price = num(f.get("price")), promo = num(f.get("promo"));
  if (promo != null && (price == null || promo >= price)) return { error: "Le prix promo doit être plus bas que le prix." };
  const fin = str(f, "promo_until", 10);
  if (promo != null && fin && fin < today()) return { error: "La date de fin de la promo est déjà passée." };
  await db.upsert<SoinRow>("soins", { id, price, promo, promo_label: str(f, "promo_label", 40), promo_until: promo != null && /^\d{4}-\d\d-\d\d$/.test(fin) ? fin : null, complement: num(f.get("complement")), cure: num(f.get("cure")), duration: num(f.get("duration")), visible: f.get("visible") === "on" });
  refreshPublic(); done();
  return { ok: "Enregistré." };
}
/** Le prix d'une cure est rangé sur le soin répété. */
export async function saveCure(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const id = str(f, "id"), s = (await readSoins()).find((x) => x.id === id && !x.zones && !x.cure_de);
  if (!s) return { error: "Soin inconnu." };
  await db.upsert<SoinRow>("soins", { id, price: s.price, promo: s.promo, promo_label: s.promo_label, complement: s.complement, duration: s.duration, visible: s.visible, cure: num(f.get("cure")) });
  refreshPublic(); done();
  return { ok: "Enregistré." };
}

/** Une prestation ajoutée par le cabinet, sans toucher au code du site. */
export async function saveFiche(_: State, f: FormData): Promise<State> {
  await requireAdmin();
  const tous = await readSoins(), rows = await db.list<SoinRow>("soins");
  let id = str(f, "id", 80);
  const old = id ? rows.find((r) => r.id === id)?.fiche : undefined;
  if (id && !old) return { error: "Prestation introuvable." };
  const nom = str(f, "nom", 60), court = str(f, "court", 110), texte = str(f, "texte", 1500), groupe = GROUPES.find((g) => g.id === f.get("groupe"))?.id;
  if (!nom || !court || !texte || !groupe) return { error: "Indiquez le nom, la phrase et la description." };
  const base = groupe === "cures" ? tous.find((s) => s.id === f.get("soin") && !s.cure_de && !s.zones) : undefined;
  const seances = Math.round(num(f.get("seances")) ?? 3);
  if (groupe === "cures" && (seances < 2 || seances > 20)) return { error: "Une cure compte entre 2 et 20 séances." };
  const price = num(f.get("price")), duration = num(f.get("duration"));
  if (!id && ((price != null && price <= 0) || (duration != null && (duration < 5 || duration > 480)))) return { error: "Vérifiez le prix et la durée." };
  let image = old?.image ?? "";
  const photo = String(f.get("photo") ?? "");
  if (photo) {
    const data = photo.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/)?.[1];
    if (!data || data.length > 850_000 || !data.startsWith("/9j/")) return { error: "Cette photo n’a pas pu être lue. Essayez-en une autre." };
    image = `/image/${(await db.insert<{ id: string; data: string }>("photos", { data })).id}`;
    if (old?.image) await db.remove("photos", old.image.replace("/image/", "")).catch(() => {});
  }
  if (!image && !base) return { error: "Ajoutez une photo." };
  if (!id) {
    const slug = nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "soin";
    const pris = new Set([...tous.map((s) => s.id), ...rows.map((r) => r.id)]);
    id = slug;
    for (let k = 2; pris.has(id) || pris.has(`cure-${id}`); k++) id = `${slug}-${k}`;
  }
  const fiche: Fiche = { nom, groupe, court, texte, image, intensif: f.get("intensif") === "on", cible: base ? [] : MODULES.filter((m) => f.getAll("cible").includes(m)), ...(groupe === "cures" && { seances, soin: base?.id ?? "" }) };
  await db.upsert<SoinRow>("soins", { id, fiche, ...(old ? {} : { price, duration, visible: true }) });
  refreshPublic(); done();
  return { ok: old ? "Enregistré." : "Ajoutée à la carte." };
}
/** Retirée du site, mais son nom reste lisible dans les anciens rendez-vous. */
export async function archiveFiche(f: FormData) {
  await requireAdmin();
  const r = await db.one<SoinRow>("soins", { id: str(f, "id", 80) });
  if (r?.fiche) { await db.upsert<SoinRow>("soins", { id: r.id, fiche: { ...r.fiche, archive: true } }); refreshPublic(); }
  done();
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
    const faux: string[] = [];
    next.hours = Array.from({ length: 7 }, (_, i) => { const from = str(f, `from${i}`, 5), to = str(f, `to${i}`, 5); const a = str(f, `pa${i}`, 5), b = str(f, `pb${i}`, 5);
      if (f.get(`open${i}`) !== "on" || !from || !to || from >= to) return null;
      if (a && b && !(from <= a && a < b && b <= to)) faux.push(JOURS[i]);
      return { from, to, ...(a && b ? { pause: { from: a, to: b } } : {}) };
    });
    if (faux.length) return { error: `Vérifiez la pause du ${faux.join(", ").toLowerCase()} : elle doit tomber pendant la journée.` };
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
  refreshPublic();
  if (has("slot")) try { await syncPauses(next.hours); } catch (e) { console.error("pauses", e); note = " Google Agenda n’a pas répondu : enregistrez à nouveau pour y afficher les pauses."; }
  done();
  return { ok: `Enregistré.${note}` };
}

/* Import d'un agenda papier ou d'un tableau */
export type ImportRow = { first_name: string; last_name: string; phone: string; email: string; day: string; time: string; soins: string[]; duration: number; note: string };
/** Enregistre des lignes relues à l'écran. Une cliente ou un rendez-vous déjà connus ne sont jamais doublés. */
export async function importRows(rows: ImportRow[]): Promise<{ fiches: number; rdv: number; deja: number; error?: string }> {
  await requireAdmin();
  const t = { fiches: 0, rdv: 0, deja: 0 };
  if (!Array.isArray(rows) || rows.length > 50) return { ...t, error: "Trop de lignes d’un coup." };
  await readSoins();
  const net = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max), cle = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, ""), num9 = (v: string) => v.replace(/\D/g, "").slice(-9);
  const [clients, appts] = await Promise.all([db.list<Client>("clients"), db.list<Appointment>("appointments")]);
  try {
    for (const r of rows) {
      const first_name = net(r.first_name, 60), last_name = net(r.last_name, 60), email = net(r.email, 120).toLowerCase(), phone = net(r.phone, 30), note = net(r.note, 2000);
      if (!first_name && !last_name) continue;
      const nom = cle(first_name + last_name), meme = (c: Client) => cle(c.first_name + c.last_name) === nom;
      // Même e-mail ou même numéro avec le même nom, ou même nom complet sans rien qui le contredise.
      let c = clients.find((x) => meme(x) && ((email && x.email === email) || (num9(phone).length === 9 && num9(x.phone) === num9(phone)))) ?? clients.find((x) => meme(x) && first_name && last_name && !(email && x.email && x.email !== email) && !(phone && x.phone && num9(x.phone) !== num9(phone)));
      const date_ok = /^\d{4}-\d\d-\d\d$/.test(r.day) && /^\d\d:\d\d$/.test(r.time);
      // Un prénom seul : on ne le rattache qu'à une fiche du même prénom seul.
      c ??= !(first_name && last_name) ? clients.find((x) => meme(x) && !(phone && x.phone && num9(x.phone) !== num9(phone)) && !(email && x.email && x.email !== email)) : undefined;
      if (!c) { c = await db.insert<Client>("clients", { first_name, last_name, email, phone, notes: date_ok ? "" : note }); clients.push(c); t.fiches++; }
      else if ((!c.email && email) || (!c.phone && phone)) { Object.assign(c, { email: c.email || email, phone: c.phone || phone }); await db.update<Client>("clients", { id: c.id, email: c.email, phone: c.phone }); }
      if (!date_ok) continue;
      const starts_at = toInstant(r.day, r.time), at = Date.parse(starts_at);
      if (appts.some((a) => a.client_id === c.id && a.starts_at && Date.parse(a.starts_at) === at && a.status !== "annule")) { t.deja++; continue; }
      const a = await db.insert<Appointment>("appointments", { client_id: c.id, account_id: c.account_id ?? null, soins: (Array.isArray(r.soins) ? r.soins : []).filter((x) => connu(x)).slice(0, 8), starts_at, duration: Math.min(480, Math.max(10, Math.round(Number(r.duration)) || 60)), note, status: at < Date.now() ? "honore" : "confirme", preference: "", seen_at: new Date().toISOString(), remind_by: "email", source: "admin" });
      appts.push(a); t.rdv++;
      await push(a.id);
    }
  } catch (e) { console.error("import", e instanceof Error ? e.message : e); return { ...t, error: "L’enregistrement s’est arrêté." }; }
  done();
  return t;
}
