import "server-only";
import { db, DEMO, type Appointment } from "./db";
import { dayOf, timeOf } from "./dates";
import { pull } from "./google";
import type { Settings } from "./settings";
import { hasHours, openDays, PROVISOIRES } from "./slots";

const live = (a: Appointment) => Boolean(a.starts_at) && (a.status === "confirme" || a.status === "demande");
/** Créneaux déjà pris, sans aucun nom. */
export async function busySlots(except?: string) {
  if (DEMO) return [];
  const google = await pull();
  const own = (await db.list<Appointment>("appointments")).filter((a) => live(a) && a.id !== except);
  return [...own, ...google].map(({ starts_at, duration }) => ({ starts_at, duration }));
}
export async function isFree(s: Settings, day: string, time: string, duration: number, except?: string) {
  const free = openDays(hasHours(s.hours) ? s.hours : PROVISOIRES, s.slot, duration, await busySlots(except)).find((x) => x.day === day);
  return Boolean(free?.slots.includes(time));
}
/** Vrai si rien d'autre n'occupe cet instant, sans regarder les horaires d'ouverture : pour un horaire proposé par le cabinet. */
export async function isClear(at: string, duration: number, except: string) {
  const from = Date.parse(at), to = from + duration * 60_000;
  return !(await busySlots(except)).some((b) => b.starts_at && Date.parse(b.starts_at) < to && Date.parse(b.starts_at) + b.duration * 60_000 > from);
}
export const split = (at: string) => ({ day: dayOf(at), time: timeOf(at) });
