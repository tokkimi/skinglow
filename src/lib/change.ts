import type { Appointment } from "./db";

/**
 * Ce qui est arrivé à un horaire déjà fixé, gardé dans `preference` :
 * propose|instant (le cabinet propose, la cliente doit répondre), accepte|avant, refuse|instant, deplace|avant, annule.
 */
export type Change = { kind: "propose" | "accepte" | "refuse" | "deplace" | "annule"; at: string };
export function change(a: Pick<Appointment, "starts_at" | "preference">): Change | null {
  if (!a.starts_at) return null;
  const [kind, at = ""] = a.preference.split("|");
  return ["propose", "accepte", "refuse", "deplace", "annule"].includes(kind) ? { kind: kind as Change["kind"], at } : null;
}
/** Délai prévu aux conditions générales pour déplacer ou annuler. */
export const NOTICE = 24 * 3600_000;
export type VisitData = Pick<Appointment, "soins" | "starts_at" | "preference" | "status" | "duration"> & { token: string; late: boolean };
