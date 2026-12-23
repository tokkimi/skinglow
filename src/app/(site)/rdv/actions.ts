"use server";
import { headers } from "next/headers";
import { isClear, isFree } from "@/lib/agenda";
import { change, NOTICE } from "@/lib/change";
import { toInstant } from "@/lib/dates";
import { db, type Appointment } from "@/lib/db";
import { notifyChange } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { readSettings } from "@/lib/settings";
import { hasHours } from "@/lib/slots";
import { byToken } from "@/lib/visit";

type Result = { ok: true } | { ok: false; error: string };
const no = (error: string): Result => ({ ok: false, error });
const TAKEN = "Ce créneau vient d’être pris. Choisissez-en un autre.";

async function mine(token: string, notice = true) {
  if (!rateLimit(`visit:${clientIp({ headers: await headers() } as Request)}`, 20, 900_000)) return "Trop d’essais. Réessayez dans un quart d’heure.";
  const a = await byToken(String(token));
  if (!a?.starts_at || !["confirme", "demande"].includes(a.status) || Date.parse(a.starts_at) < Date.now()) return "Ce rendez-vous ne peut plus être modifié.";
  if (notice && Date.parse(a.starts_at) - Date.now() < NOTICE) return "À moins de 24 heures du rendez-vous, écrivez ou appelez directement Skin Glow.";
  return a;
}
const save = async (a: Appointment, row: Partial<Appointment>) => {
  const saved = await db.update<Appointment>("appointments", { id: a.id, seen_at: null, ...row });
  await notifyChange(saved).catch((e) => console.error("notification", e));
};

export async function cancelVisit(token: string): Promise<Result> {
  try {
    const a = await mine(token);
    if (typeof a === "string") return no(a);
    await save(a, { status: "annule", preference: "annule" });
    return { ok: true };
  } catch (e) { console.error("visit cancel", e); return no("L’annulation n’est pas passée. Réessayez."); }
}
export async function moveVisit(token: string, day: string, time: string): Promise<Result> {
  try {
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || !/^\d\d:\d\d$/.test(time)) return no("Choisissez un jour et une heure.");
    const a = await mine(token);
    if (typeof a === "string") return no(a);
    const s = await readSettings();
    if (!(await isFree(s, day, time, a.duration, a.id))) return no(TAKEN);
    const at = toInstant(day, time);
    await db.update<Appointment>("appointments", { id: a.id, starts_at: at });
    // Quelqu'un a pu prendre ce créneau à la même seconde : on revient alors en arrière.
    if (!(await isClear(at, a.duration, a.id))) { await db.update<Appointment>("appointments", { id: a.id, starts_at: a.starts_at }); return no(TAKEN); }
    await save(a, { status: hasHours(s.hours) ? a.status : "demande", preference: `deplace|${a.starts_at}`, reminded_at: null, confirmed_at: null });
    return { ok: true };
  } catch (e) { console.error("visit move", e); return no("Le changement n’est pas passé. Réessayez."); }
}
/** Réponse à l'horaire proposé par le cabinet : possible jusqu'au rendez-vous. */
export async function answerVisit(token: string, yes: boolean): Promise<Result> {
  try {
    const a = await mine(token, false);
    if (typeof a === "string") return no(a);
    const c = change(a);
    if (c?.kind !== "propose") return no("Cette proposition n’est plus d’actualité. Rechargez la page.");
    if (!yes) { await save(a, { preference: `refuse|${c.at}` }); return { ok: true }; }
    if (Date.parse(c.at) < Date.now() || !(await isClear(c.at, a.duration, a.id))) return no("Cet horaire n’est plus libre. Choisissez-en un autre.");
    await save(a, { starts_at: c.at, status: "confirme", preference: `accepte|${a.starts_at}`, reminded_at: null, confirmed_at: null });
    return { ok: true };
  } catch (e) { console.error("visit answer", e); return no("Votre réponse n’est pas passée. Réessayez."); }
}
