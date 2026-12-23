"use client";
import { useActionState } from "react";
import { mailInvoice } from "@/app/admin/actions";
import { intl } from "@/lib/message";

type P = { doc: "facture" | "recu"; id: string; email: string; phone: string; url: string; message: string; mailFirst: boolean; canMail: boolean };
/** Envoie une facture ou un reçu : e-mail avec le PDF joint, ou WhatsApp avec le lien du PDF. */
export function SendDoc({ doc, id, email, phone, url, message, mailFirst, canMail }: P) {
  const [state, action, busy] = useActionState(mailInvoice, null);
  const nom = doc === "recu" ? "le reçu" : "la facture", tel = intl(phone);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="doc" value={doc} />
      <button className={`btn ${mailFirst || !tel ? "btn-primary -order-1" : ""}`} disabled={busy || !email || !canMail}>{busy ? "Envoi en cours" : "Envoyer par e-mail"}</button>
      {tel && <a className={`btn ${mailFirst ? "" : "btn-primary -order-1"}`} href={`https://wa.me/${tel}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">Envoyer par WhatsApp</a>}
      <a className="btn" href={url} target="_blank" rel="noopener noreferrer">Voir {nom} en PDF</a>
      {!email && <p className="small text-center">Pour l’e-mail, ajoutez son adresse dans sa fiche.</p>}
      {state?.ok && <p role="status" className="text-center text-[0.875rem] text-success">{state.ok}</p>}{state?.error && <p role="alert" className="text-center text-[0.875rem] text-danger">{state.error}</p>}
    </form>
  );
}
