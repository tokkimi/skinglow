/** Prix d'un soin : normal, en promotion, ou « en complément » quand il s'ajoute à un autre soin. */
export type Tarif = { price: number | null; promo: number | null; complement?: number | null };
const plein = (s: Tarif) => (s.price == null ? null : Number(s.promo ?? s.price));
export const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Le prix de chaque soin d'une même visite, dans l'ordre reçu ; null si le prix n'est pas réglé.
 * Le prix « en complément » demande un autre soin : si tous les soins choisis sont des compléments, le plus cher reste au prix normal.
 */
export function tarifs(list: Tarif[]): (number | null)[] {
  const reduit = (s: Tarif) => s.price != null && s.complement != null && Number(s.complement) < plein(s)!;
  const principal = list.length && list.every(reduit) ? list.reduce((m, s, i) => (plein(s)! > plein(list[m])! ? i : m), 0) : -1;
  return list.map((s, i) => (list.length > 1 && reduit(s) && i !== principal ? Number(s.complement) : plein(s)));
}
/** Total et économie. Un soin sans prix n'efface pas le total : il est compté à part. */
export function compte<T extends Tarif>(list: T[]) {
  const prix = tarifs(list), sans = list.filter((_, i) => prix[i] == null);
  const total = cents(prix.reduce((n: number, p) => n + (p ?? 0), 0));
  return { prix, total, sans, economie: cents(list.reduce((n, s, i) => n + (prix[i] == null ? 0 : Number(s.price)), 0) - total) };
}
