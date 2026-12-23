import { chf } from "@/lib/dates";
import type { SoinPublic } from "@/lib/settings";

/** Prix et durée, seulement quand ils sont réglés dans l'admin. */
export function Price({ s, className = "" }: { s: SoinPublic; className?: string }) {
  if (s.price == null && !s.duration) return null;
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2.5 ${className}`}>
      {s.price != null && <span className="font-medium">{chf(s.promo ?? s.price)}</span>}
      {s.price != null && s.promo != null && <><s className="text-muted"><span className="sr-only">au lieu de </span>{chf(s.price)}</s>{s.promo_label && <span className="small">{s.promo_label}</span>}</>}
      {s.duration ? <span className="small">{s.duration} min</span> : null}
    </p>
  );
}
