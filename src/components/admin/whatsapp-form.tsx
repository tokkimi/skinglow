"use client";
import { connectWhatsapp, disconnectWhatsapp, testWhatsapp } from "@/app/admin/actions";
import { Form } from "./ui";

const TEXTE = { numero: "La clé fonctionne, mais aucun numéro n’est encore connecté dans ce compte YCloud. Scannez le QR code avec WhatsApp Business, puis rouvrez cette page : le reste se fait tout seul.", attente: "Numéro connecté. Meta relit les deux messages, en général sous 24 à 48 heures. En attendant, les rappels partent par e-mail.", refuse: "Numéro connecté, mais Meta n’a pas approuvé le message de rappel. Les rappels partent par e-mail.", pret: "Tout est branché. Les rappels partent tout seuls de votre numéro, la veille.", erreur: "YCloud ne répond pas ou la clé n’est plus valable. Les rappels partent par e-mail. Collez une nouvelle clé pour rebrancher." };
export function WhatsappForm({ etat, from }: { etat: "absent" | keyof typeof TEXTE; from: string }) {
  return (
    <div className="grid gap-6">
      {etat !== "absent" && <p role="status" className={etat === "pret" ? "text-success" : ""}>{TEXTE[etat]} <span className="text-muted">{from}</span></p>}
      {(etat === "absent" || etat === "erreur") && (
        <Form action={connectWhatsapp} submit="Brancher WhatsApp" className="grid gap-5">
          <label><span className="label">Clé API YCloud</span><input className="field" type="password" name="cle" required autoComplete="off" spellCheck={false} maxLength={200} /></label>
        </Form>
      )}
      {etat === "pret" && (
        <Form action={testWhatsapp} submit="Envoyer un essai" small className="grid gap-5">
          <label><span className="label">Recevoir un essai au</span><input className="field" type="tel" name="phone" required maxLength={21} placeholder="+41 79 000 00 00" /></label>
        </Form>
      )}
      {etat !== "absent" && <form action={disconnectWhatsapp}><button className="btn btn-xs">Débrancher</button></form>}
    </div>
  );
}
