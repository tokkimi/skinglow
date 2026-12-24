import { chf } from "@/lib/dates";
import type { SoinPublic } from "@/lib/settings";
import { compte } from "@/lib/tarifs";
import { heures } from "./slot-picker";

/** Le prix d'un soin dans une sélection : l'ancien prix reste visible quand une promo ou le tarif « en complément » s'applique. */
export function Ligne({ list, i, className = "" }: { list: SoinPublic[]; i: number; className?: string }) {
  const s = list[i], p = compte(list).prix[i];
  if (p == null) return <span className={`text-muted ${className}`}>Prix à confirmer</span>;
  return <span className={className}>{p < Number(s.price) && <s className="mr-2 text-muted"><span className="sr-only">au lieu de </span>{chf(Number(s.price))}</s>}{chf(p)}</span>;
}

/** Durée, économie et total : le même récapitulatif dans le panier, après le scan et avant de valider. */
export function Total({ list, className = "" }: { list: SoinPublic[]; className?: string }) {
  if (!list.length) return null;
  const c = compte(list), rien = c.sans.length === list.length;
  return (
    <div className={className} aria-live="polite">
      <p className="flex justify-between gap-4 text-ink-soft"><span>Durée à prévoir</span><span>{heures(Math.max(30, list.reduce((n, s) => n + (s.duration ?? 60), 0)))}</span></p>
      {c.economie > 0 && <p className="mt-1.5 flex justify-between gap-4 text-ink-soft"><span>Votre économie</span><span>{chf(c.economie)}</span></p>}
      <p className="mt-2.5 flex items-baseline justify-between gap-4 text-[1.0625rem] font-medium"><span>{c.sans.length && !rien ? "Total provisoire" : "Total"}</span><span>{rien ? "À confirmer" : chf(c.total)}</span></p>
      {c.sans.length > 0 && !rien && <p className="small mt-1.5">Sans {c.sans.map((s) => s.nom).join(", ")} : Skin Glow vous confirme {c.sans.length > 1 ? "ces prix" : "ce prix"}.</p>}
      {list.some((s) => s.cure_de) && <p className="small mt-1.5">Vous réservez la première séance de la cure. Les deux suivantes se fixent ensemble au cabinet.</p>}
    </div>
  );
}
