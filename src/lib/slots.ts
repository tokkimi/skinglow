import { addDays, dayOf, timeOf, toInstant, today, weekday } from "./dates";
import type { Hours } from "./settings";

export const HORIZON = 45;
const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export type Day = { day: string; slots: string[] };

/** Créneaux libres par jour. Une journée sans horaire est fermée. */
export function openDays(hours: Hours, step: number, duration: number, busy: { starts_at: string | null; duration: number }[], now = new Date()): Day[] {
  const taken = busy.filter((b) => b.starts_at).map((b) => ({ day: dayOf(b.starts_at!), from: min(timeOf(b.starts_at!)), to: min(timeOf(b.starts_at!)) + b.duration }));
  const start = today();
  return Array.from({ length: HORIZON }, (_, i) => addDays(start, i + 1)).map((day) => {
    const h = hours[weekday(day)];
    if (!h) return { day, slots: [] };
    const slots: string[] = [];
    for (let m = min(h.from); m + duration <= min(h.to); m += step)
      if (!taken.some((t) => t.day === day && m < t.to && m + duration > t.from) && new Date(toInstant(day, hhmm(m))) > now) slots.push(hhmm(m));
    return { day, slots };
  });
}
/** En attendant les vrais horaires du cabinet : du lundi au samedi, et chaque demande reste à confirmer. */
export const PROVISOIRES: Hours = [...Array(6).fill({ from: "09:00", to: "18:00" }), null];
export const hasHours = (h: Hours) => h.some(Boolean);
