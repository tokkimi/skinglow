import Link from "next/link";
import { Importer } from "@/components/admin/importer";
import { reservables } from "@/content/soins";
import { readSoins } from "@/lib/settings";

export const maxDuration = 60;

export default async function Page() {
  const soins = reservables(await readSoins()).map(({ id, nom, duration }) => ({ id, nom, duration }));
  return (
    <>
      <Link href="/admin/clientes" className="link text-[0.875rem] text-muted">Toutes les clientes</Link>
      <h1 className="t2 mt-4">Importer</h1>
      <p className="mt-3 max-w-[40rem] text-ink-soft">Prenez votre agenda papier en photo, ou choisissez un fichier Excel. Les rendez-vous et les fiches se remplissent, vous relisez, puis vous ajoutez.</p>
      <Importer soins={soins} />
    </>
  );
}
