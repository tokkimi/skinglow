import { noms } from "@/content/soins";
import { address } from "./address";
import { dayOf, longDay, timeOf } from "./dates";
import type { Appointment, Client } from "./db";
import type { Settings } from "./settings";

export const fill = (x: string, a: Appointment, c: Client, s: Settings) =>
  Object.entries({ prenom: c.first_name, date: longDay(dayOf(a.starts_at!)), heure: timeOf(a.starts_at!), soin: noms(a.soins), adresse: address(s), telephone: s.phone }).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, v), x);

/** 079 … → 4179…, prêt pour WhatsApp. */
export const intl = (phone: string) => phone.replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "41");

/** Le résumé du rendez-vous, affiché en tête des e-mails. */
export function visitLines(a: Appointment, kind: "confirme" | "rappel" | "propose" | "annule"): [string, string][] {
  if (!a.starts_at) return [];
  const at = (iso: string) => `${longDay(dayOf(iso))}, ${timeOf(iso)}`, to = kind === "propose" ? a.preference.split("|")[1] : "";
  return [["Soin", noms(a.soins)], ...(to ? [["Horaire actuel", at(a.starts_at)], ["Nouvel horaire proposé", at(to)]] as [string, string][] : [["Date", longDay(dayOf(a.starts_at))], ["Heure", timeOf(a.starts_at)]] as [string, string][])];
}

export const GERER = "Pour modifier ou annuler votre rendez-vous : ";
/** Ajoute le lien personnel juste avant la signature. */
export const avecLien = (texte: string, url: string) => { const p = texte.trim().split(/\n{2,}/), l = `${GERER}${url}`; return (/^(à bientôt|merci|cordialement|bien à vous)[^.]*$/i.test(p.at(-1)!) ? [...p.slice(0, -1), l, p.at(-1)!] : [...p, l]).join("\n\n"); };
export const PROPOSE = "Bonjour {prenom},\n\nJe dois déplacer votre rendez-vous du {date} à {heure} ({soin}).\n\nJe vous propose : {nouveau}.\n\nPour accepter ou choisir un autre horaire : {lien}\n\nMerci de votre compréhension,\nSkin Glow Geneva";
export const ANNULE = "Bonjour {prenom},\n\nVotre rendez-vous du {date} à {heure} ({soin}) est annulé.\n\nPour choisir une autre date, écrivez-moi au {telephone}.\n\nÀ bientôt,\nSkin Glow Geneva";
