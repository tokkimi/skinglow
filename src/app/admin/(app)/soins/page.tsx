import { SoinForm } from "@/components/admin/forms";
import { readSoins } from "@/lib/settings";

export default async function SoinsAdmin() {
  const soins = (await readSoins()).filter((s) => !s.cure_de);
  return (
    <>
      <h1 className="t2">Soins et prix</h1>
      <p className="mt-2 text-muted">Un prix ou une durée laissés vides ne s’affichent pas sur le site.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">{soins.map((s) => <section key={s.id} className="up p-6"><h2 className="t3 mb-5">{s.nom}</h2><SoinForm s={s} /></section>)}</div>
    </>
  );
}
