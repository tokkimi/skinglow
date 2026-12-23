import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { payInvoice, voidInvoice } from "@/app/admin/actions";
import { METHODS } from "@/components/admin/lists";
import { SendDoc } from "@/components/admin/mail-invoice";
import { Confirm } from "@/components/admin/ui";
import { chf, fullDay, today } from "@/lib/dates";
import { db, type Client, type Invoice } from "@/lib/db";
import { docUrl } from "@/lib/doc";
import { canMail } from "@/lib/mail";
import { whatsappDoc } from "@/lib/mails";
import { address, readSettings } from "@/lib/settings";

export async function generateMetadata({ params }: PageProps<"/admin/comptabilite/factures/[id]">): Promise<Metadata> {
  const i = await db.one<Invoice>("invoices", { id: (await params).id });
  return { title: { absolute: `Facture ${i?.number ?? ""} Skin Glow` } };
}

export default async function Facture({ params }: PageProps<"/admin/comptabilite/factures/[id]">) {
  const i = await db.one<Invoice>("invoices", { id: (await params).id });
  if (!i) notFound();
  const [c, s] = await Promise.all([db.one<Client>("clients", { id: i.client_id }), readSettings()]);
  return (
    <>
      <Link href="/admin/comptabilite?vue=factures" className="no-print link small">Toutes les factures</Link>
      <div className="mt-5 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <article className="rounded-[1.25rem] bg-white p-7 sm:p-12 print:p-0" style={{ boxShadow: "0 10px 40px rgba(92,76,60,.1)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Skin Glow Geneva" className="w-44" />
          <div className="mt-10 grid grid-cols-2 gap-8 text-[0.8125rem]">
            <p>{s.legal_name && <>{s.legal_name}<br /></>}{address(s)}<br />{s.phone}{s.email && <><br />{s.email}</>}{s.ide && <><br />IDE {s.ide}</>}</p>
            <p><span className="text-muted">Facturé à</span><br /><span className="font-medium">{c?.first_name} {c?.last_name}</span>{c?.email && <><br />{c.email}</>}</p>
          </div>
          <h1 className="t2 mt-12">Facture {i.number}</h1>
          <p className="mt-2 text-ink-soft">{fullDay(i.date)}{i.due && i.status === "a_payer" && `, à régler avant le ${fullDay(i.due)}`}</p>
          <table className="mt-9 w-full tabular-nums"><thead><tr className="border-b border-line-strong text-right text-[0.8125rem] text-muted"><th className="pb-3 text-left font-normal">Désignation</th><th className="font-normal">Qté</th><th className="font-normal">Prix</th><th className="font-normal">Total</th></tr></thead>
            <tbody>{i.lines.map((l, k) => <tr key={k} className="border-b border-line text-right"><td className="py-3.5 text-left">{l.label}</td><td>{l.qty}</td><td className="pl-3">{l.price.toFixed(2)}</td><td className="pl-3">{(l.qty * l.price).toFixed(2)}</td></tr>)}</tbody></table>
          <div className="mt-6 text-right">{Number(i.vat) > 0 && <p className="text-muted">Dont TVA {Number(i.vat_rate)} % : {Number(i.vat).toFixed(2)} CHF</p>}<p className="t3 mt-1">Total {chf(Number(i.total))}</p></div>
          <p className="mt-9 text-[0.8125rem] text-ink-soft">{i.status === "payee" ? `Payée le ${fullDay(i.paid_at!)}${i.method ? `, ${i.method}` : ""}.` : i.status === "annulee" ? "Facture annulée." : s.iban && `Règlement par virement : ${s.iban}`}</p>
          {i.note && <p className="mt-3 text-[0.8125rem] text-ink-soft">{i.note}</p>}
        </article>
        <aside className="no-print up grid gap-5 p-6">
          {c && i.status !== "annulee" && (["facture", ...(i.status === "payee" ? ["recu"] : [])] as ("facture" | "recu")[]).map((d) => <section key={d} className="grid gap-4"><h2 className="font-medium">{d === "recu" ? "Reçu de paiement" : "Facture"}</h2><SendDoc doc={d} id={i.id} email={c.email} phone={c.phone} url={docUrl(d, i.id)} message={whatsappDoc(d, c, docUrl(d, i.id))} mailFirst canMail={canMail()} /></section>)}
          {i.status === "a_payer" && <form action={payInvoice} className="grid gap-4 border-t border-line pt-5"><input type="hidden" name="id" value={i.id} /><label><span className="label">Réglée le</span><input className="field" type="date" name="paid_at" defaultValue={today()} /></label><label><span className="label">Par</span><select className="field" name="method">{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label><button className="btn btn-primary btn-sm">Marquer comme payée</button></form>}
          {i.status !== "annulee" && <Confirm id={i.id} action={voidInvoice} ask="Annuler cette facture ?">Annuler la facture</Confirm>}
        </aside>
      </div>
    </>
  );
}
