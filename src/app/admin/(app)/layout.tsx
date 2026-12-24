import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/nav";
import { Sync } from "@/components/admin/sync";
import { requireAdmin } from "@/lib/auth";
import { Registre } from "@/components/admin/registre";
import { readSoins } from "@/lib/settings";
import { isNew } from "@/lib/new";
import { db, DEMO, type Appointment, type SoinRow } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administration", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [all, rows, carte] = await Promise.all([db.list<Appointment>("appointments"), db.list<SoinRow>("soins"), readSoins()]);
  const noms = [...rows.flatMap((r) => (r.fiche ? [{ id: r.id, nom: r.fiche.nom }] : [])), ...carte.map(({ id, nom }) => ({ id, nom }))];
  const waiting = all.filter((a) => a.status === "demande" || isNew(a)).length;
  return (
    <div className="mx-auto w-full max-w-[84rem] px-4 pb-24 sm:px-8">
      <header className="no-print flex h-24 items-center justify-between gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/admin"><img src="/logo-petit.svg" alt="Skin Glow Geneva" width={1246} height={836} className="h-[4.25rem] w-auto" /></Link>
        <div className="flex items-center gap-5 text-[0.8125rem]"><Link href="/" className="link">Voir le site</Link>{!DEMO && <form action={logout}><button className="link">Déconnexion</button></form>}</div>
      </header>
      {DEMO && <p className="no-print mb-6 rounded-[1rem] bg-sand px-5 py-3 text-[0.8125rem]"><strong className="font-medium">Démonstration.</strong> Les clientes et les chiffres sont fictifs, et rien n’est conservé. Le vrai suivi démarre dès que la base de données est branchée.</p>}
      <Sync />
      <AdminNav waiting={waiting} />
      <main className="pt-10"><Registre noms={noms}>{children}</Registre></main>
    </div>
  );
}
