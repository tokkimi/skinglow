import Link from "next/link";
import { ClientForm } from "@/components/admin/forms";
import { ModalForm } from "@/components/admin/modal-form";
import { dayOf, fullDay } from "@/lib/dates";
import { db, type Appointment, type Client } from "@/lib/db";

export default async function Clientes({ searchParams }: PageProps<"/admin/clientes">) {
  const q = String((await searchParams).q ?? "").trim();
  const [clients, appts] = await Promise.all([db.list<Client>("clients"), db.list<Appointment>("appointments")]);
  const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const list = clients.filter((c) => norm(`${c.first_name} ${c.last_name} ${c.email} ${c.phone}`).includes(norm(q))).sort((a, b) => a.first_name.localeCompare(b.first_name));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-5"><h1 className="t2">Clientes</h1><div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto"><Link href="/admin/importer" className="btn btn-sm">Importer</Link><a href="/api/admin/export" download className="btn btn-sm">Télécharger Excel</a><div className="max-sm:order-first max-sm:col-span-2 max-sm:[&>button]:w-full"><ModalForm label="Nouvelle cliente" title="Nouvelle cliente" primary><ClientForm /></ModalForm></div></div></div>
      <form className="mt-8 max-w-md"><input className="field" type="search" name="q" defaultValue={q} placeholder="Chercher un nom, un e-mail, un numéro" aria-label="Chercher une cliente" /></form>
      <ul className="up mt-7 px-6 py-2">
        {list.map((c) => {
          const seen = appts.filter((a) => a.client_id === c.id && a.status === "honore" && a.starts_at).map((a) => dayOf(a.starts_at!)).sort();
          return <li key={c.id} className="border-b border-line last:border-0"><Link href={`/admin/clientes/${c.id}`} className="grid grid-cols-[1fr_auto] gap-x-6 py-4 hover:text-cocoa sm:grid-cols-[1.2fr_1.4fr_auto]"><span className="font-medium">{c.first_name} {c.last_name}</span><span className="truncate text-muted max-sm:order-3 max-sm:col-span-full">{c.phone || c.email}</span><span className="text-right text-[0.8125rem] text-muted">{seen.length ? `${seen.length} visite${seen.length > 1 ? "s" : ""}, ${fullDay(seen.at(-1)!)}` : "Pas encore venue"}</span></Link></li>;
        })}
        {!list.length && <li className="py-6 text-muted">{q ? "Aucune cliente ne correspond." : "Vos clientes apparaîtront ici dès la première demande."}</li>}
      </ul>
    </>
  );
}
