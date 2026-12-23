import { chf } from "@/lib/dates";
import type { SoinPublic } from "@/lib/settings";

/** Prix et durée, seulement quand ils sont réglés dans l'admin. */
export function Price({ s, className = "", plus = false }: { s: SoinPublic; className?: string; plus?: boolean }) {
  if (s.price == null && !s.duration) return null;
  return (
    <div className={className}>
    <p className="flex flex-wrap items-baseline gap-x-2.5">
      {s.price != null && <span className="font-medium">{chf(s.promo ?? s.price)}</span>}
      {s.price != null && s.promo != null && <><s className="text-muted"><span className="sr-only">au lieu de </span>{chf(s.price)}</s>{s.promo_label && <span className="small">{s.promo_label}</span>}</>}
      {s.duration ? <span className="small">{s.duration} min</span> : null}
    </p>
      {plus && s.price != null && s.complement != null && <p className="small mt-1">{chf(s.complement)} en complément d’un autre soin</p>}
      {plus && s.cure != null && <p className="small mt-1">Cure de 3 séances : {chf(s.cure)}</p>}
    </div>
  );
}
