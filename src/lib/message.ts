import { noms } from "@/content/soins";
import { address } from "./address";
import { dayOf, longDay, timeOf } from "./dates";
import type { Appointment, Client } from "./db";
import type { Settings } from "./settings";

export const fill = (x: string, a: Appointment, c: Client, s: Settings) =>
  Object.entries({ prenom: c.first_name, date: longDay(dayOf(a.starts_at!)), heure: timeOf(a.starts_at!), soin: noms(a.soins), adresse: address(s), telephone: s.phone }).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, v), x);

/** 079 … → 4179…, prêt pour WhatsApp. */
export const intl = (phone: string) => phone.replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "41");
