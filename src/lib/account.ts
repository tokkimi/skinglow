import "server-only";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { same, sha } from "./auth";
import { db, DEMO, type Account, type Appointment } from "./db";

const COOKIE = "sg_client", HINT = "sg_in", DAYS = 90;
/** Le jeton dépend du mot de passe : en changer déconnecte tous les appareils. */
const sign = (id: string, exp: number, hash: string) => createHmac("sha256", process.env.APP_SECRET ?? "demo").update(`client.${id}.${exp}.${sha(hash)}`).digest("hex");

export async function openAccount(a: Account) {
  const exp = Date.now() + DAYS * 864e5, c = await cookies();
  const base = { secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DAYS * 86400 } as const;
  c.set(COOKIE, `${a.id}.${exp}.${sign(a.id, exp, a.password_hash)}`, { ...base, httpOnly: true });
  // Simple repère d'affichage, sans valeur de connexion.
  c.set(HINT, "1", base);
}
export async function closeAccount() { const c = await cookies(); c.delete(COOKIE); c.delete(HINT); }

export async function currentAccount(): Promise<Account | null> {
  const [id, exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!id || !sig || !(Number(exp) > Date.now())) return null;
  // En démonstration, la base vit en mémoire : l'exemple est retrouvé par son e-mail.
  const a = await db.one<Account>("accounts", DEMO ? { email: DEMO_EMAIL } : { id });
  return a && (DEMO || same(sig, sign(id, Number(exp), a.password_hash))) ? a : null;
}
export const DEMO_EMAIL = "alba@example.com";

export type MyAppointment = Pick<Appointment, "id" | "soins" | "starts_at" | "preference" | "status" | "duration">;
/** Uniquement ses rendez-vous, et sans les notes du cabinet. */
export async function myAppointments(a: Account): Promise<MyAppointment[]> {
  return (await db.list<Appointment>("appointments", { account_id: a.id })).map(({ id, soins, starts_at, preference, status, duration }) => ({ id, soins, starts_at, preference, status, duration }));
}
