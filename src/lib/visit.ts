import "server-only";
import { createHmac } from "node:crypto";
import { same } from "./auth";
import { NOTICE, type VisitData } from "./change";
import { db, type Appointment } from "./db";

/** Lien personnel d'un rendez-vous : il ouvre celui-là, et rien d'autre. */
const sign = (id: string) => createHmac("sha256", process.env.APP_SECRET ?? "demo").update(`visit.${id}`).digest("hex").slice(0, 40);
export const visitToken = (id: string) => `${id}.${sign(id)}`;
const base = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const visitUrl = (id: string) => `${base}/rdv/${visitToken(id)}`;

export async function byToken(token: string): Promise<Appointment | null> {
  const [id, sig] = token.split(".");
  if (!/^[0-9a-f-]{36}$/.test(id ?? "") || !sig || !same(sig, sign(id))) return null;
  return db.one<Appointment>("appointments", { id });
}
export const visitData = ({ id, soins, starts_at, preference, status, duration }: Appointment): VisitData => ({ token: visitToken(id), soins, starts_at, preference, status, duration, late: Boolean(starts_at) && Date.parse(starts_at!) - Date.now() < NOTICE });
