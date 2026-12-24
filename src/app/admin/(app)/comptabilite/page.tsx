import Link from "next/link";
import { deleteExpense } from "@/app/admin/actions";
import { Bars } from "@/components/admin/bars";
import { ExpenseForm, InvoiceForm } from "@/components/admin/forms";
import { ModalForm } from "@/components/admin/modal-form";
import { Confirm } from "@/components/admin/ui";
import { addDays, chf, fullDay, today } from "@/lib/dates";
import { db, type Appointment, type Client, type Expense, type Invoice } from "@/lib/db";
import { readSoins } from "@/lib/settings";

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const FULL = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const VUES = [["resultat", "Résultat"], ["factures", "Factures"], ["depenses", "Dépenses"]] as const;
const sum = (l: { total?: number; amount?: number; vat?: number }[], k: "total" | "amount" | "vat") => Math.round(l.reduce((n, x) => n + Number(x[k] ?? 0), 0) * 100) / 100;

export default async function Compta({ searchParams }: PageProps<"/admin/comptabilite">) {
  const q = await searchParams, t = today();
  const [invoices, expenses, clients, soins] = await Promise.all([db.list<Invoice>("invoices"), db.list<Expense>("expenses"), db.list<Client>("clients"), readSoins()]);
  const years = [...new Set([t.slice(0, 4), ...invoices.map((i) => i.date.slice(0, 4)), ...expenses.map((e) => e.date.slice(0, 4))])].sort().reverse();
  const year = years.includes(String(q.annee)) ? String(q.annee) : years[0];
  const from = q.facturer ? await db.one<Appointment>("appointments", { id: String(q.facturer) }) : null;
  const vue = VUES.find(([v]) => v === q.vue)?.[0] ?? "resultat";
  const name = new Map(clients.map((c) => [c.id, `${c.first_name} ${c.last_name}`.trim()]));
  // Comptabilité à l'encaissement : une recette compte à la date du paiement.
  const paid = invoices.filter((i) => i.status === "payee" && i.paid_at?.startsWith(year));
  const spent = expenses.filter((e) => e.date.startsWith(year));
  const due = invoices.filter((i) => i.status === "a_payer");
  const months = FULL.map((label, m) => { const k = `${year}-${String(m + 1).padStart(2, "0")}`; const a = sum(paid.filter((i) => i.paid_at!.startsWith(k)), "total"), b = sum(spent.filter((e) => e.date.startsWith(k)), "amount"); return { label, a, b }; });
  const A = sum(paid, "total"), B = sum(spent, "amount");
  const group = (rows: [string, number][]) => [...rows.reduce((m, [k, v]) => m.set(k, (m.get(k) ?? 0) + v), new Map<string, number>())].sort((x, y) => y[1] - x[1]);
  const table = (title: string, rows: [string, number][]) => <section className="up p-6"><h2 className="font-medium">{title}</h2>{rows.length ? <dl className="mt-3 text-[0.8125rem]">{rows.map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-2.5 last:border-0"><dt>{k}</dt><dd className="tabular-nums">{chf(v)}</dd></div>)}</dl> : <p className="small mt-3">Rien pour {year}.</p>}</section>;
  const bySoin = group(paid.flatMap((i) => i.lines.map((l) => [l.label, l.qty * l.price] as [string, number])));
  const props = { clients: [...clients].sort((a, b) => a.first_name.localeCompare(b.first_name)), soins: soins.filter((s) => !s.zones).map(({ id, nom, price, promo, complement }) => ({ id, nom, price, promo, complement })), today: t, due: addDays(t, 10) };
  const list = invoices.filter((i) => i.date.startsWith(year)).sort((a, b) => b.number.localeCompare(a.number));

  if (from) return <><Link href="/admin/comptabilite?vue=factures" className="link small">Toutes les factures</Link><h1 className="t2 mt-3">Nouvelle facture</h1><div className="up mt-7 max-w-2xl p-6 sm:p-9"><InvoiceForm {...props} from={from} /></div></>;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-5"><h1 className="t2">Comptabilité</h1><div className="flex flex-wrap gap-4"><ModalForm label="Nouvelle facture" title="Nouvelle facture" primary><InvoiceForm {...props} /></ModalForm><ModalForm label="Ajouter une dépense" title="Nouvelle dépense"><ExpenseForm today={t} /></ModalForm></div></div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="grid w-full grid-cols-3 gap-3 sm:w-auto">{VUES.map(([v, l]) => <Link key={v} href={`/admin/comptabilite?vue=${v}&annee=${year}`} aria-current={v === vue ? "page" : undefined} className="pick h-12 text-[0.8125rem] sm:w-32">{l}</Link>)}</div>
        <div className="flex items-center gap-4">{years.map((y) => <Link key={y} href={`/admin/comptabilite?vue=${vue}&annee=${y}`} aria-current={y === year ? "page" : undefined} className="tabular-nums text-muted aria-[current=page]:font-medium aria-[current=page]:text-ink">{y}</Link>)}<a href={`/admin/comptabilite/export?annee=${year}`} className="btn btn-xs">Exporter {year}</a></div>
      </div>

      {vue === "resultat" && <>
        <dl className="mt-7 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">{([["Recettes encaissées", A], ["Dépenses", B], ["Résultat", A - B], ["À encaisser", sum(due, "total")]] as const).map(([l, v]) => <div key={l} className="up p-5 sm:p-6"><dt className="text-[0.8125rem] text-ink-soft">{l}</dt><dd className="t3 mt-2 !text-[clamp(1.35rem,5vw,2rem)]">{chf(Math.round(v * 100) / 100)}</dd></div>)}</dl>
        <section className="up mt-6 p-6"><Bars title={`Mois par mois en ${year}`} unit=" CHF" series={["Recettes", "Dépenses"]} data={months.map((m, i) => ({ label: MONTHS[i], full: `${m.label} ${year}`, values: [m.a, m.b] }))} /></section>
        <section className="up mt-6 overflow-x-auto p-6"><h2 className="font-medium">Compte de résultat {year}</h2>
          <table className="mt-3 w-full min-w-[28rem] text-[0.8125rem] tabular-nums"><thead><tr className="text-right text-muted"><th className="py-2 text-left font-normal">Mois</th><th className="font-normal">Recettes</th><th className="font-normal">Dépenses</th><th className="font-normal">Résultat</th></tr></thead>
            <tbody>{months.filter((m) => m.a || m.b).map((m) => <tr key={m.label} className="border-t border-line text-right"><td className="py-2.5 text-left">{m.label}</td><td>{chf(m.a)}</td><td>{chf(m.b)}</td><td>{chf(Math.round((m.a - m.b) * 100) / 100)}</td></tr>)}</tbody>
            <tfoot><tr className="border-t border-line-strong text-right font-medium"><td className="py-3 text-left">Total</td><td>{chf(A)}</td><td>{chf(B)}</td><td>{chf(Math.round((A - B) * 100) / 100)}</td></tr></tfoot></table>
        </section>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">{table("Recettes par soin", bySoin)}{table("Dépenses par catégorie", group(spent.map((e) => [e.category, Number(e.amount)])))}{table("Moyens de paiement", group(paid.map((i) => [i.method || "Non précisé", Number(i.total)])))}</div>
        {(sum(paid, "vat") > 0 || sum(spent, "vat") > 0) && <div className="mt-6">{table("TVA", [["TVA encaissée", sum(paid, "vat")], ["TVA payée sur les dépenses", sum(spent, "vat")], ["Solde", Math.round((sum(paid, "vat") - sum(spent, "vat")) * 100) / 100]])}</div>}
      </>}

      {vue === "factures" && <ul className="up mt-7 px-6 py-2">{list.map((i) => <li key={i.id} className="border-b border-line last:border-0"><Link href={`/admin/comptabilite/factures/${i.id}`} className="grid grid-cols-[1fr_auto] gap-x-5 py-4 hover:text-cocoa sm:grid-cols-[7rem_7rem_1fr_8rem_8rem]"><span className="font-medium tabular-nums">{i.number}</span><span className="tabular-nums text-muted max-sm:order-3">{fullDay(i.date)}</span><span className="truncate max-sm:order-4 max-sm:col-span-full">{name.get(i.client_id)}</span><span className={`text-right max-sm:order-3 ${i.status === "a_payer" ? "text-cocoa" : "text-muted"}`}>{i.status === "payee" ? "Payée" : i.status === "annulee" ? "Annulée" : i.due && i.due < t ? "En retard" : "À payer"}</span><span className="text-right font-medium tabular-nums max-sm:order-2">{chf(Number(i.total))}</span></Link></li>)}{!list.length && <li className="py-6 text-muted">Aucune facture en {year}.</li>}</ul>}

      {vue === "depenses" && <ul className="up mt-7 px-6 py-2">{spent.sort((a, b) => b.date.localeCompare(a.date)).map((e) => <li key={e.id} className="grid grid-cols-[1fr_auto] gap-x-5 border-b border-line py-4 last:border-0 sm:grid-cols-[7rem_1fr_9rem_8rem_auto]"><span className="tabular-nums text-muted">{fullDay(e.date)}</span><span className="max-sm:order-3">{e.supplier || e.category}{e.note && <span className="small block">{e.note}</span>}</span><span className="text-muted max-sm:order-4 max-sm:text-right">{e.category}</span><span className="text-right font-medium tabular-nums max-sm:order-2">{chf(Number(e.amount))}</span><span className="max-sm:order-5"><Confirm id={e.id} action={deleteExpense} ask="Supprimer ?" className="link small">Supprimer</Confirm></span></li>)}{!spent.length && <li className="py-6 text-muted">Aucune dépense en {year}.</li>}</ul>}
    </>
  );
}
