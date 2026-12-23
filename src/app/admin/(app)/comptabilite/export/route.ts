import { isAdmin } from "@/lib/auth";
import { db, type Client, type Expense, type Invoice } from "@/lib/db";

/** Journal de l'année, lisible dans Excel : une ligne par encaissement ou dépense. */
export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("Accès refusé", { status: 401 });
  const year = /^\d{4}$/.exec(new URL(request.url).searchParams.get("annee") ?? "")?.[0] ?? String(new Date().getFullYear());
  const [invoices, expenses, clients] = await Promise.all([db.list<Invoice>("invoices"), db.list<Expense>("expenses"), db.list<Client>("clients")]);
  const name = new Map(clients.map((c) => [c.id, `${c.first_name} ${c.last_name}`.trim()]));
  const rows = [
    ...invoices.filter((i) => i.status === "payee" && i.paid_at?.startsWith(year)).map((i) => [i.paid_at!, "Recette", i.number, name.get(i.client_id) ?? "", i.lines.map((l) => l.label).join(" + "), i.method, Number(i.total), Number(i.vat)]),
    ...expenses.filter((e) => e.date.startsWith(year)).map((e) => [e.date, "Dépense", "", e.supplier, [e.category, e.note].filter(Boolean).join(", "), "", -Number(e.amount), -Number(e.vat)]),
  ].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  // Une cellule texte ne doit jamais être lue comme une formule.
  const cell = (v: string | number) => (typeof v === "number" ? v.toFixed(2) : `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`);
  const csv = [["Date", "Type", "Facture", "Tiers", "Détail", "Paiement", "Montant CHF", "Dont TVA"], ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  return new Response(`\uFEFF${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="skin-glow-comptabilite-${year}.csv"`, "Cache-Control": "no-store" } });
}
