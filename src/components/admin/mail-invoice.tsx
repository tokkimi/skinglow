"use client";
import { useActionState } from "react";
import { mailInvoice } from "@/app/admin/actions";

export function MailInvoice({ id, email }: { id: string; email: string }) {
  const [state, action, busy] = useActionState(mailInvoice, null);
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-primary btn-sm" disabled={busy || !email}>{busy ? "Envoi en cours" : "Envoyer à la cliente"}</button>
      {!email && <p className="small text-center">Ajoutez son e-mail dans sa fiche.</p>}
      {state?.ok && <p role="status" className="text-center text-[0.8125rem] text-success">{state.ok}</p>}{state?.error && <p role="alert" className="text-center text-[0.8125rem] text-danger">{state.error}</p>}
    </form>
  );
}
