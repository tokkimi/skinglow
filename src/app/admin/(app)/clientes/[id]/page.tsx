import Link from "next/link";
import { notFound } from "next/navigation";
import { AppointmentForm } from "@/components/admin/appointment-form";
import { AppointmentRow } from "@/components/admin/appointment-row";
import { ClientForm, DeleteClient } from "@/components/admin/forms";
import { ModalForm } from "@/components/admin/modal-form";
import { Form } from "@/components/admin/ui";
import { linkAccount, resetAccount } from "@/app/admin/actions";
import { chf, fullDay } from "@/lib/dates";
import { db, type Account, type Appointment, type Client, type Invoice } from "@/lib/db";
import { noms } from "@/content/soins";
import { canMail } from "@/lib/mail";
import { readSettings, readSoins } from "@/lib/settings";

export default async function Fiche({ params }: PageProps<"/admin/clientes/[id]">) {
  const { id } = await params;
  const [clients, appts, invoices, settings, all] = await Promise.all([db.list<Client>("clients"), db.list<Appointment>("appointments", { client_id: id }), db.list<Invoice>("invoices", { client_id: id }), readSettings(), readSoins()]);
  const c = clients.find((x) => x.id === id);
  if (!c) notFound();
  const account = c.account_id ? await db.one<Account>("accounts", { id: c.account_id }) : c.email ? await db.one<Account>("accounts", { email: c.email }) : null;
  const soins = all.filter((s) => !s.zones).map(({ id, nom, duration }) => ({ id, nom, duration }));
  const spent = invoices.filter((i) => i.status === "payee").reduce((n, i) => n + Number(i.total), 0);
  return (
    <>
      <Link href="/admin/clientes" className="link small">Toutes les clientes</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-5"><h1 className="t2">{c.first_name} {c.last_name}</h1><ModalForm label="Nouveau rendez-vous" title="Nouveau rendez-vous" primary><AppointmentForm clients={clients} client_id={c.id} soins={soins} /></ModalForm></div>
      <p className="mt-2 text-muted">{appts.filter((a) => a.status === "honore").length} visites, {chf(spent)} réglés</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="up self-start p-6"><h2 className="t3 mb-5">Fiche</h2><ClientForm c={c} /><div className="mt-7 border-t border-line pt-5"><DeleteClient id={c.id} /></div></section>
        <div className="grid gap-6 self-start">
          <section className="up p-6"><h2 className="t3">Espace client</h2>
            {!account && <p className="mt-2 text-muted">Elle n’a pas encore créé son espace.</p>}
            {account && c.account_id && <><p className="mt-2 text-ink-soft">Son espace est relié à cette fiche.</p>{account.wishlist.length > 0 && <p className="mt-2 text-ink-soft">Wishlist : {noms(account.wishlist)}</p>}<Form action={resetAccount} submit="Mot de passe oublié" className="mt-4"><input type="hidden" name="id" value={c.id} /></Form></>}
            {account && !c.account_id && <><p className="mt-2 text-ink-soft">Un compte existe avec le même e-mail. Vérifiez avec elle qu’il lui appartient, puis reliez-le : elle verra tous ses rendez-vous.</p><Form action={linkAccount} submit="Relier son espace" className="mt-4"><input type="hidden" name="id" value={c.id} /></Form></>}
          </section>
          <section className="up p-6"><h2 className="t3">Rendez-vous</h2><ul className="mt-1">{appts.sort((a, b) => (b.starts_at ?? "9").localeCompare(a.starts_at ?? "9")).map((a) => <AppointmentRow key={a.id} a={a} client={c} clients={clients} soins={soins} settings={settings} canMail={canMail()} hideName />)}{!appts.length && <li className="py-4 text-muted">Aucun rendez-vous.</li>}</ul></section>
          <section className="up p-6"><h2 className="t3">Factures</h2><ul className="mt-2">{invoices.sort((a, b) => b.number.localeCompare(a.number)).map((i) => <li key={i.id} className="border-b border-line last:border-0"><Link className="flex justify-between py-3 hover:text-cocoa" href={`/admin/comptabilite/factures/${i.id}`}><span>{i.number}, {fullDay(i.date)}</span><span className="tabular-nums">{chf(Number(i.total))}</span></Link></li>)}{!invoices.length && <li className="py-4 text-muted">Aucune facture.</li>}</ul></section>
        </div>
      </div>
    </>
  );
}
