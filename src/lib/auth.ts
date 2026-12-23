import "server-only";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, DEMO } from "./db";

const COOKIE = "sg_admin";
/** La session tient jusqu'à la déconnexion ou un changement de mot de passe ; `proxy.ts` prolonge le cookie à chaque visite. */
const DAYS = 400;
type AdminRow = { id: number; password_hash: string | null; activation_hash: string | null };

export const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const sha = (v: string) => createHash("sha256").update(v).digest("hex");
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return same(scryptSync(password, salt, 64).toString("hex"), hash);
}
export const adminRow = () => db.one<AdminRow>("admin", { id: 1 });

/** Le jeton dépend du mot de passe : en changer déconnecte tous les appareils. */
const sign = (exp: number, hash: string) => createHmac("sha256", process.env.APP_SECRET ?? "demo").update(`${exp}.${sha(hash)}`).digest("hex");

export async function openSession(hash: string) {
  const exp = Date.now() + DAYS * 864e5;
  (await cookies()).set(COOKIE, `${exp}.${sign(exp, hash)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DAYS * 86400 });
}
export const closeSession = async () => void (await cookies()).delete(COOKIE);

export async function isAdmin() {
  if (DEMO) return true;
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!exp || !sig) return false;
  const row = await adminRow();
  return Boolean(row?.password_hash && same(sig, sign(Number(exp), row.password_hash)));
}
/** À appeler dans chaque page et chaque action de l'admin. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/connexion");
}
