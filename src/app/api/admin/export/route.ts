import writeXlsxFile, { type Row } from "write-excel-file/node";
import { noms } from "@/content/soins";
import { isAdmin } from "@/lib/auth";
import { dayOf, timeOf, today } from "@/lib/dates";
import { db, type Appointment, type Client, type Invoice } from "@/lib/db";
import { readSoins } from "@/lib/settings";

export const maxDuration = 60;
const STATUT = { demande: "À confirmer", confirme: "Confirmé", honore: "Venue", annule: "Annulé", absent: "Absente" }, FACTURE = { a_payer: "À payer", payee: "Payée", annulee: "Annulée" };
const titres = (t: string[]): Row => t.map((value) => ({ value, fontWeight: "bold" as const, backgroundColor: "#EFE8E0" }));
const txt = (value: string) => ({ value, type: String }), n = (value: number) => ({ value, type: Number }), jour = (d: string | null | undefined) => (d ? { value: new Date(`${d}T00:00:00Z`), type: Date, format: "dd.mm.yyyy" } : null);

/** Tout le fichier du cabinet dans un classeur : clientes, agenda, factures. */
export async function GET() {
  if (!(await isAdmin())) return new Response("Reconnectez-vous à l’administration.", { status: 401 });
  await readSoins();
  const [clients, appts, factures] = await Promise.all([db.list<Client>("clients"), db.list<Appointment>("appointments"), db.list<Invoice>("invoices")]);
  const par = new Map(clients.map((c) => [c.id, c])), now = Date.now(), nom = (id: string) => { const c = par.get(id); return c ? `${c.first_name} ${c.last_name}`.trim() : ""; };
  const visites = (id: string) => appts.filter((a) => a.client_id === id && a.starts_at).sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!));
  const L = [...clients].sort((a, b) => (a.last_name || a.first_name).localeCompare(b.last_name || b.first_name, "fr")).map((c): Row => {
    const v = visites(c.id), venues = v.filter((a) => a.status === "honore"), next = v.find((a) => (a.status === "confirme" || a.status === "demande") && Date.parse(a.starts_at!) > now);
    return [txt(c.first_name), txt(c.last_name), txt(c.phone), txt(c.email), n(venues.length), jour(venues.at(-1) && dayOf(venues.at(-1)!.starts_at!)), jour(next && dayOf(next.starts_at!)), txt(next ? timeOf(next.starts_at!) : ""), n(factures.filter((i) => i.client_id === c.id && i.status === "payee").reduce((t, i) => t + Number(i.total), 0)), txt(c.notes), jour(dayOf(c.created_at))];
  });
  const R = appts.filter((a) => a.starts_at).sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!)).map((a): Row => { const c = par.get(a.client_id); return [jour(dayOf(a.starts_at!)), txt(timeOf(a.starts_at!)), n(a.duration), txt(c?.first_name ?? ""), txt(c?.last_name ?? ""), txt(c?.phone ?? ""), txt(c?.email ?? ""), txt(noms(a.soins)), txt(STATUT[a.status]), txt([a.message, a.note].filter(Boolean).join("\n"))]; });
  const F = [...factures].sort((a, b) => a.number.localeCompare(b.number)).map((i): Row => [txt(i.number), jour(i.date), txt(nom(i.client_id)), txt(i.lines.map((l) => l.label).join(", ")), n(Number(i.total)), txt(FACTURE[i.status]), jour(i.paid_at), txt(i.method)]);
  const w = (...l: number[]) => l.map((width) => ({ width }));
  const buf = await writeXlsxFile([
    { sheet: "Clientes", stickyRowsCount: 1, columns: w(16, 18, 18, 30, 9, 15, 20, 9, 14, 50, 14), data: [titres(["Prénom", "Nom", "Téléphone", "E-mail", "Visites", "Dernière visite", "Prochain rendez-vous", "Heure", "Total réglé (CHF)", "Notes", "Fiche créée le"]), ...L] },
    { sheet: "Rendez-vous", stickyRowsCount: 1, columns: w(13, 9, 13, 16, 18, 18, 30, 34, 13, 50), data: [titres(["Date", "Heure", "Durée (min)", "Prénom", "Nom", "Téléphone", "E-mail", "Soins", "Statut", "Notes"]), ...R] },
    { sheet: "Factures", stickyRowsCount: 1, columns: w(13, 13, 26, 40, 13, 12, 13, 13), data: [titres(["Numéro", "Date", "Cliente", "Soins", "Total (CHF)", "Statut", "Payée le", "Payée par"]), ...F] },
  ]).toBuffer();
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="skin-glow-clientes-${today()}.xlsx"`, "Cache-Control": "private, no-store" } });
}
