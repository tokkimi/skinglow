import { addDays, dayOf, timeOf, today, weekday } from "./dates";
import type { Hours } from "./settings";

export const HORIZON = 180;
const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export type Day = { day: string; slots: string[] };

/** Créneaux libres par jour. Une journée sans horaire est fermée. */
export function openDays(hours: Hours, step: number, duration: number, busy: { starts_at: string | null; duration: number }[]): Day[] {
  const taken = busy.filter((b) => b.starts_at).flatMap((b) => {
    // Une absence peut courir sur plusieurs jours : chacun est bloqué, à l'heure de Genève.
    const end = new Date(Date.parse(b.starts_at!) + b.duration * 60_000), first = dayOf(b.starts_at!), last = dayOf(end), out: { day: string; from: number; to: number }[] = [];
    for (let day = first; day <= last; day = addDays(day, 1)) out.push({ day, from: day === first ? min(timeOf(b.starts_at!)) : 0, to: day === last ? min(timeOf(end)) : 1440 });
    return out;
  });
  // On commence demain : aucun créneau ne peut être déjà passé.
  const start = today();
  return Array.from({ length: HORIZON }, (_, i) => addDays(start, i + 1)).map((day) => {
    const h = hours[weekday(day)];
    if (!h) return { day, slots: [] };
    const slots: string[] = [];
    for (let m = min(h.from); m + duration <= min(h.to); m += step)
      if (!taken.some((t) => t.day === day && m < t.to && m + duration > t.from)) slots.push(hhmm(m));
    return { day, slots };
  });
}
/** Horaires de la fiche Google. Tant que le cabinet ne les a pas validés dans Réglages, chaque demande reste à confirmer. */
export const PROVISOIRES: Hours = [...Array(6).fill({ from: "09:00", to: "19:00" }), null];
export const hasHours = (h: Hours) => h.some(Boolean);
