import "server-only";
import { change } from "./change";
import { chf, dayOf, fullDay, longDay, timeOf } from "./dates";
import type { Appointment, Client, Invoice } from "./db";
import type { Extra } from "./mail";
import { avecLien, fill, GERER, visitLines } from "./message";
import type { Doc } from "./pdf";
import type { Settings } from "./settings";
import { visitUrl } from "./visit";

/** Tous les e-mails du cabinet sont écrits ici ; les fonctions d'envoi n'ont plus qu'à choisir le bon. */
export type Mail = { subject: string; text: string; extra: Extra };
const site = process.env.SITE_URL || "https://skinglow-geneva.com";
const FIN = "À bientôt,\nSkin Glow Geneva", AGENDA = `Ouvrir l’agenda : ${site}/admin/rendez-vous`;
export const nom = (c: Client) => `${c.first_name} ${c.last_name}`.trim();
const joindre = (c: Client, phone = c.phone): [string, string][] => [["Cliente", nom(c)], ...(phone ? [["Téléphone", phone]] as [string, string][] : []), ...(c.email ? [["E-mail", c.email]] as [string, string][] : [])];
const at = (iso: string) => `${longDay(dayOf(iso))}, ${timeOf(iso)}`;
const para = (...x: (string | false | null | undefined)[]) => x.filter(Boolean).join("\n\n");
const lien = (a: Appointment) => `${GERER}${visitUrl(a.id)}`;

export function confirmation(a: Appointment, c: Client, s: Settings): Mail {
  return { subject: fill(s.confirm_subject, a, c, s), text: avecLien(fill(s.confirm, a, c, s), visitUrl(a.id)), extra: { details: visitLines(a, "confirme") } };
}
export function rappel(a: Appointment, c: Client, s: Settings): Mail {
  return { subject: fill(s.reminder_subject, a, c, s), text: avecLien(fill(s.reminder, a, c, s), visitUrl(a.id)), extra: { details: visitLines(a, "rappel") } };
}
export function reservation(a: Appointment, c: Client, phone: string, s: Settings): { gerante: Mail; cliente: Mail } {
  const attente = a.status === "demande", lignes = visitLines(a, "confirme");
  return {
    gerante: {
      subject: `${attente ? "Rendez-vous à confirmer" : "Nouveau rendez-vous"} : ${nom(c)}, ${longDay(dayOf(a.starts_at!))}`,
      text: para(attente ? "Une nouvelle demande vient d’arriver. Elle attend votre confirmation." : "Un nouveau rendez-vous vient d’être pris en ligne.", a.message, AGENDA),
      extra: { titre: attente ? "Rendez-vous à confirmer" : "Nouveau rendez-vous", details: [...joindre(c, phone), ...lignes, ["Notifications", a.remind_by === "whatsapp" ? "WhatsApp" : "E-mail"]] },
    },
    cliente: attente
      ? { subject: "Votre demande de rendez-vous est bien reçue", text: para(`Bonjour ${c.first_name},`, "Votre demande de rendez-vous est bien arrivée et votre créneau est réservé. Vous recevrez un message dès que le cabinet l’aura confirmé.", lien(a), FIN), extra: { details: lignes } }
      : confirmation(a, c, s),
  };
}
/** La cliente a déplacé, annulé ou répondu depuis son lien. */
export function changement(a: Appointment, c: Client): { gerante: Mail; cliente: Mail } | null {
  const k = change(a);
  if (!k || !a.starts_at || k.kind === "propose") return null;
  const attente = a.status === "demande", bonjour = `Bonjour ${c.first_name},`;
  const details = [...visitLines(a, "confirme"), ...(k.kind === "deplace" || k.kind === "accepte" ? [["Ancien horaire", at(k.at)]] as [string, string][] : [])];
  const fait = { annule: "a annulé son rendez-vous", deplace: "a déplacé son rendez-vous", accepte: "a accepté le nouvel horaire", refuse: "garde son horaire actuel" }[k.kind];
  const [subject, text] = {
    annule: ["Votre rendez-vous est annulé", para(bonjour, "Votre rendez-vous est bien annulé.", `Reprendre rendez-vous : ${site}/rendez-vous`, FIN)],
    deplace: [attente ? "Votre nouvel horaire est bien reçu" : "Votre rendez-vous est déplacé", para(bonjour, attente ? "Votre nouveau créneau est réservé. Vous recevrez un message dès que le cabinet l’aura confirmé." : "Votre rendez-vous est bien déplacé.", lien(a), FIN)],
    accepte: ["Votre nouvel horaire est confirmé", para(bonjour, "Merci, votre rendez-vous est confirmé à ce nouvel horaire.", lien(a), FIN)],
    refuse: ["Votre rendez-vous garde son horaire", para(bonjour, "C’est noté, votre rendez-vous reste à l’horaire prévu.", lien(a), FIN)],
  }[k.kind];
  return {
    gerante: { subject: `${nom(c)} ${fait}`, text: para(`${nom(c)} ${fait}.${attente && k.kind === "deplace" ? " Le nouvel horaire attend votre confirmation." : ""}`, AGENDA), extra: { details: [...joindre(c), ...details] } },
    cliente: { subject, text, extra: { details } },
  };
}
/** Le cabinet a changé l'horaire d'un rendez-vous déjà confirmé. */
export function deplaceParCabinet(a: Appointment, c: Client, avant: string): Mail {
  return { subject: "Votre rendez-vous change d’horaire", text: para(`Bonjour ${c.first_name},`, "L’horaire de votre rendez-vous a été modifié. S’il ne vous convient pas, vous pouvez en choisir un autre avec le bouton ci-dessous.", lien(a), FIN), extra: { details: [...visitLines(a, "confirme"), ["Ancien horaire", at(avant)]] } };
}
export function document(doc: Doc, i: Invoice, c: Client, s: Settings, url: string, a?: Appointment | null): Mail {
  const paye = i.status === "payee", total = chf(Number(i.total)), soinLe: [string, string][] = a?.starts_at ? [["Date du soin", fullDay(dayOf(a.starts_at))]] : [];
  if (doc === "recu") return {
    subject: "Votre reçu de paiement", text: para(`Bonjour ${c.first_name},`, "Merci pour votre visite. Votre paiement est bien reçu, vous trouverez votre reçu en pièce jointe.", `Ouvrir mon reçu : ${url}`, FIN),
    extra: { details: [["Montant réglé", total], ["Payé le", fullDay(i.paid_at!)], ...(i.method ? [["Moyen de paiement", i.method]] as [string, string][] : []), ["Soin", i.lines.map((l) => l.label).join(", ")], ...soinLe, ["Facture", i.number]] },
  };
  return {
    subject: `Votre facture ${i.number}`,
    text: para(`Bonjour ${c.first_name},`, paye ? `Voici votre facture, déjà payée le ${fullDay(i.paid_at!)}. Vous la trouverez aussi en pièce jointe.` : `Voici votre facture${i.due ? `, à régler avant le ${fullDay(i.due)}` : ""}. Vous la trouverez aussi en pièce jointe.${s.iban ? `\nRèglement par virement : ${s.iban}` : ""}`, i.note, `Ouvrir ma facture : ${url}`, FIN),
    extra: { titre: `Facture ${i.number}`, details: [["Date", fullDay(i.date)], ["Cliente", nom(c)], ...soinLe], facture: { lignes: i.lines, pied: [["Total", total], ...(Number(i.vat) > 0 ? [[`Dont TVA ${Number(i.vat_rate)} %`, `${Number(i.vat).toFixed(2)} CHF`]] as [string, string][] : [])] } },
  };
}
export const whatsappDoc = (doc: Doc, c: Client, url: string) => `Bonjour ${c.first_name},\n\n${doc === "recu" ? "Merci pour votre visite. Voici votre reçu de paiement" : "Voici votre facture"} : ${url}\n\n${FIN}`;
