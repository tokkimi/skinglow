import type { Appointment } from "./db";
/** Rendez-vous pris en ligne et pas encore vu dans l'admin. */
export const isNew = (a: Appointment) => a.source !== "admin" && !a.seen_at && a.status === "confirme" && Boolean(a.starts_at) && Date.parse(a.starts_at!) > Date.now();
