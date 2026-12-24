import { archiveFiche } from "@/app/admin/actions";
import { CureForm, FicheForm } from "@/components/admin/fiche-form";
import { SoinForm } from "@/components/admin/forms";
import { ModalForm } from "@/components/admin/modal-form";
import { Confirm } from "@/components/admin/ui";
import { GROUPES } from "@/content/soins";
import { db, type SoinRow } from "@/lib/db";
import { readSoins } from "@/lib/settings";

export default async function SoinsAdmin() {
  const [tous, rows] = await Promise.all([readSoins(), db.list<SoinRow>("soins")]);
  const soins = tous.filter((s) => !s.zones), fiches = new Map(rows.map((r) => [r.id, r.fiche]));
  const base = soins.filter((s) => !s.cure_de).map(({ id, nom }) => ({ id, nom }));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-5"><h1 className="t2">Soins et prix</h1><ModalForm label="Ajouter une prestation" title="Nouvelle prestation" primary><FicheForm soins={base} /></ModalForm></div>
      <p className="mt-3 max-w-[42rem] text-muted">Un prix ou une durée laissés vides ne s’affichent pas sur le site. Réglez un prix de cure sur un soin, et sa cure de 3 séances apparaît d’elle-même.</p>
      {GROUPES.map((g) => {
        const list = soins.filter((s) => s.groupe === g.id);
        return list.length > 0 && (
          <section key={g.id} className="mt-12">
            <h2 className="t2 !text-[1.5rem]">{g.titre}</h2>
            <div className="mt-5 grid gap-6 lg:grid-cols-2">
              {list.map((s) => {
                const f = fiches.get(s.id);
                return (
                  <section key={s.id} className="up p-6">
                    <h3 className="t3 mb-5">{s.nom}</h3>
                    {s.cure_de && !f ? <CureForm soin={s.cure_de.soin} prix={tous.find((x) => x.id === s.cure_de!.soin)?.cure ?? null} /> : <SoinForm s={f ? { ...s, ...VIERGE, ...rows.find((r) => r.id === s.id) } : s} />}
                    {f && <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-line pt-5"><ModalForm label="Modifier la fiche" title={s.nom}><FicheForm id={s.id} f={f} soins={base} /></ModalForm><Confirm id={s.id} action={archiveFiche} ask="La retirer du site ?">Retirer</Confirm></div>}
                  </section>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
// Une prestation ajoutée affiche les prix saisis, et non ceux calculés pour le site.
const VIERGE = { price: null, promo: null, promo_label: "", promo_until: null, complement: null, cure: null, duration: null, visible: true };
