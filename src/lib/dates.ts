/** Tout le cabinet vit à l'heure de Genève, quel que soit l'appareil. */
export const TZ = "Europe/Zurich";

// Créer un formateur coûte cher sur téléphone : on les garde.
const GENEVE = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const LONG = new Intl.DateTimeFormat("fr-CH", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const SHORT = new Intl.DateTimeFormat("fr-CH", { timeZone: "UTC", day: "numeric", month: "short" });

const parts = (d: Date) =>
  Object.fromEntries(GENEVE.formatToParts(d).map((p) => [p.type, p.value]));

export const dayOf = (d: Date | string) => { const p = parts(new Date(d)); return `${p.year}-${p.month}-${p.day}`; };
export const timeOf = (d: Date | string) => { const p = parts(new Date(d)); return `${p.hour}:${p.minute}`; };
export const today = () => dayOf(new Date());

/** « 2026-12-24 » + « 14:30 » à Genève → instant ISO. */
export function toInstant(day: string, time: string) {
  const guess = new Date(`${day}T${time}:00Z`);
  const p = parts(guess);
  const seen = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
  return new Date(guess.getTime() - (seen - guess.getTime())).toISOString();
}

export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 0 = lundi … 6 = dimanche */
export const weekday = (day: string) => (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
export const longDay = (day: string) => LONG.format(new Date(`${day}T12:00:00Z`));
export const shortDay = (day: string) => SHORT.format(new Date(`${day}T12:00:00Z`));
export const fullDay = (day: string) => new Intl.DateTimeFormat("fr-CH", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${day}T12:00:00Z`));
/** 1’250.50, identique sur le serveur et dans tous les navigateurs. */
export function amount(n: number) {
  const [i, d] = Math.abs(n).toFixed(2).split(".");
  return `${n < 0 ? "−" : ""}${i.replace(/\B(?=(\d{3})+$)/g, "’")}${d === "00" ? "" : `.${d}`}`;
}
export const chf = (n: number) => `${amount(n)}\u00a0CHF`;
/** 75 devient « 1 h 15 ». */
export const heures = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`);
