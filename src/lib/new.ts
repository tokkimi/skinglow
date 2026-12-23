import { change } from "./change";
import type { Appointment } from "./db";
/** Ce que la gérante n'a pas encore vu : rendez-vous pris en ligne, déplacé, annulé ou réponse de la cliente. */
export const isNew = (a: Appointment) => {
  if (a.seen_at || !a.starts_at || Date.parse(a.starts_at) < Date.now()) return false;
  const k = change(a)?.kind;
  if (a.status === "annule") return k === "annule";
  return a.status === "confirme" && (a.source !== "admin" || (k !== undefined && k !== "propose"));
};
