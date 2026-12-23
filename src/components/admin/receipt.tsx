"use client";
import { useEffect, useState, useTransition } from "react";
import { payVisit, receipt, type Receipt as Data } from "@/app/admin/actions";
import { chf, fullDay } from "@/lib/dates";
import type { Client } from "@/lib/db";
import { METHODS } from "./lists";
import { SendDoc } from "./mail-invoice";

/** Le reçu d'un rendez-vous : on note le paiement, puis il part par WhatsApp ou par e-mail. */
export function Receipt({ id, c, mail, canMail, changed }: { id: string; c: Client; mail: boolean; canMail: boolean; changed?: () => void }) {
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, go] = useTransition();
  useEffect(() => { let off = false; receipt(id).then((r) => { if (!off) setD(r); }).catch(() => { if (!off) setError("Le reçu n’a pas pu s’ouvrir. Fermez puis rouvrez."); }); return () => { off = true; }; }, [id]);
  if (!d) return <p role="status" className={error ? "text-danger" : "text-muted"}>{error || "Un instant"}</p>;
  if (d.ready) return (
    <div>
      <p className="t3">{chf(d.ready.total)}</p>
      <p className="mt-1 text-ink-soft">Payé le {fullDay(d.ready.paid_at!)}{d.ready.method && `, ${d.ready.method}`}</p>
      <p className="small mt-1 mb-6">Facture {d.ready.number}. {c.first_name} préfère {mail ? "l’e-mail" : "WhatsApp"}.</p>
      <SendDoc doc="recu" id={d.ready.id} email={c.email} phone={c.phone} url={d.ready.url} message={d.ready.message} mailFirst={mail} canMail={canMail} />
    </div>
  );
  return (
    <form className="grid grid-cols-2 gap-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? ""); setError(""); go(async () => { try { const r = await payVisit(id, { amount: v("amount"), method: v("method"), paid_at: v("paid_at") }); if (r.error) setError(r.error); else { changed?.(); setD(r); } } catch { setError("Le paiement n’est pas enregistré. Réessayez."); } }); }}>
      <p className="col-span-full text-ink-soft">{d.due ? `La facture ${d.due.number} de ${chf(d.due.total)} sera marquée comme payée.` : "Notez le paiement, le reçu est prêt juste après."}</p>
      {!d.due && <label className="col-span-full"><span className="label">Montant payé (CHF)</span><input className="field" name="amount" inputMode="decimal" required defaultValue={d.amount} /></label>}
      <label><span className="label">Payé par</span><select className="field" name="method">{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label><span className="label">Payé le</span><input className="field" type="date" name="paid_at" required defaultValue={d.today} /></label>
      {(error || d.error) && <p role="alert" className="col-span-full text-danger">{error || d.error}</p>}
      <button className="btn btn-primary col-span-full" disabled={busy}>{busy ? "Un instant" : "Créer le reçu"}</button>
    </form>
  );
}
