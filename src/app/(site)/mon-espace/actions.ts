"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { connu } from "@/content/soins";
import { closeAccount, currentAccount, DEMO_EMAIL, openAccount } from "@/lib/account";
import { checkPassword, hashPassword } from "@/lib/auth";
import { db, DEMO, type Account, type Appointment } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

type State = { ok?: string; error?: string } | null;
const SOON = "Les comptes ouvrent très bientôt. Votre wishlist et votre panier sont gardés sur cet appareil.";
const ids = z.array(z.string()).max(30).transform((a) => [...new Set(a)].filter((x) => connu(x)));
const lists = z.object({ wishlist: ids, cart: ids.transform((a) => a.slice(0, 5)) });
const parse = (v: unknown) => { try { return lists.parse(JSON.parse(String(v))); } catch { return { wishlist: [], cart: [] }; } };
const limited = async (k: string) => !rateLimit(`${k}:${clientIp({ headers: await headers() } as Request)}`, 8, 900_000);
const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
const person = z.object({ first_name: z.string().trim().min(1).max(60), last_name: z.string().trim().min(1).max(60), phone: z.string().trim().regex(/^[+\d][\d\s().-]{7,20}$/), remind_by: z.enum(["whatsapp", "email"]) });

export async function signIn(_: State, f: FormData): Promise<State> {
  if (DEMO) return { error: SOON };
  if (await limited("client-login")) return { error: "Trop d’essais. Réessayez dans un quart d’heure." };
  const a = await db.one<Account>("accounts", { email: String(f.get("email") ?? "").trim().toLowerCase() });
  if (!a || !checkPassword(String(f.get("password") ?? ""), a.password_hash)) return { error: "E-mail ou mot de passe incorrect." };
  const l = parse(f.get("lists"));
  await db.update<Account>("accounts", { id: a.id, wishlist: union(a.wishlist, l.wishlist), cart: union(a.cart, l.cart).slice(0, 5) });
  await openAccount(a);
  redirect("/mon-espace");
}
export async function signUp(_: State, f: FormData): Promise<State> {
  if (DEMO) return { error: SOON };
  if (await limited("client-create")) return { error: "Trop d’essais. Réessayez dans un quart d’heure." };
  const p = person.safeParse(Object.fromEntries(f)), email = z.email().max(120).safeParse(String(f.get("email") ?? "").trim().toLowerCase()), password = String(f.get("password") ?? "");
  if (!p.success || !email.success) return { error: "Vérifiez votre nom, votre e-mail et votre téléphone." };
  if (password.length < 8 || password.length > 200) return { error: "Choisissez un mot de passe d’au moins 8 caractères." };
  if (await db.one<Account>("accounts", { email: email.data })) return { error: "Un compte existe déjà avec cet e-mail. Connectez-vous." };
  const a = await db.insert<Account>("accounts", { ...p.data, email: email.data, password_hash: hashPassword(password), ...parse(f.get("lists")) });
  // La demande qu'elle vient d'envoyer rejoint son espace : la référence n'est connue que de son navigateur.
  const ref = z.uuid().safeParse(f.get("ref"));
  if (ref.success) {
    const r = await db.one<Appointment>("appointments", { id: ref.data });
    if (r && !r.account_id && r.source !== "admin" && Date.now() - Date.parse(r.created_at) < 2 * 3600_000) await db.update<Appointment>("appointments", { id: r.id, account_id: a.id });
  }
  await openAccount(a);
  redirect("/mon-espace");
}
/** Tant que la base n'est pas branchée, un espace fictif montre à quoi il ressemblera. */
export async function openExample() {
  if (!DEMO) redirect("/mon-espace");
  await openAccount((await db.one<Account>("accounts", { email: DEMO_EMAIL }))!);
  redirect("/mon-espace");
}
export async function signOut() { await closeAccount(); redirect("/mon-espace"); }

export async function saveLists(input: { wishlist: string[]; cart: string[] }) {
  const a = await currentAccount(), l = lists.safeParse(input);
  if (a && l.success) await db.update<Account>("accounts", { id: a.id, ...l.data });
}
export async function saveProfile(_: State, f: FormData): Promise<State> {
  const a = await currentAccount(), p = person.safeParse(Object.fromEntries(f));
  if (!a) return { error: "Reconnectez-vous." };
  if (!p.success) return { error: "Vérifiez votre nom et votre téléphone." };
  const next = String(f.get("new_password") ?? "");
  if (next && DEMO) return { error: "Indisponible dans l’exemple." };
  if (next && (next.length < 8 || !checkPassword(String(f.get("password") ?? ""), a.password_hash))) return { error: next.length < 8 ? "Le nouveau mot de passe doit avoir au moins 8 caractères." : "Le mot de passe actuel est incorrect." };
  const saved = await db.update<Account>("accounts", { id: a.id, ...p.data, ...(next ? { password_hash: hashPassword(next) } : {}) });
  if (next) await openAccount(saved);
  // Le choix vaut aussi pour les rendez-vous déjà pris.
  if (p.data.remind_by !== a.remind_by) for (const r of await db.list<Appointment>("appointments", { account_id: a.id })) if (r.starts_at && Date.parse(r.starts_at) > Date.now() && r.remind_by !== p.data.remind_by) await db.update<Appointment>("appointments", { id: r.id, remind_by: p.data.remind_by });
  return { ok: "Enregistré." };
}
export async function deleteAccount() {
  const a = await currentAccount();
  if (a && !DEMO) await db.remove("accounts", a.id);
  await closeAccount();
  redirect("/");
}
