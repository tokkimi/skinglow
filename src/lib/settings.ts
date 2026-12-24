import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { db, DEMO, type SoinRow } from "./db";
import { today } from "./dates";
import { cureDe, inscrire, SOINS, type Soin } from "@/content/soins";

/** `to` : fin de journée, tous les soins sont terminés. `pause` : le cabinet n'est pas disponible entre ces deux heures. */
export type Hours = ({ from: string; to: string; pause?: { from: string; to: string } } | null)[];
export type Settings = {
  phone: string; email: string; instagram: string;
  street: string; zip: string; city: string; lat: number; lng: number;
  /** Lundi → dimanche. Vide tant que les horaires ne sont pas réglés. */
  hours: Hours; slot: number;
  legal_name: string; ide: string; vat_rate: number; iban: string;
  reminder_subject: string; reminder: string; confirm_subject: string; confirm: string; auto_reminders: boolean;
};

export const DEFAULTS: Settings = {
  phone: "+41 79 901 49 85", email: "", instagram: "skinglowgeneva",
  street: "Route de Jussy 2", zip: "1225", city: "Chêne-Bourg", lat: 46.1954586, lng: 6.1994643,
  hours: [null, null, null, null, null, null, null], slot: 30,
  legal_name: "", ide: "", vat_rate: 0, iban: "",
  auto_reminders: true,
  confirm_subject: "Votre rendez-vous est confirmé",
  confirm: "Bonjour {prenom},\n\nVotre rendez-vous est confirmé : {soin}, {date} à {heure}.\n\n{adresse}\n\nMerci de venir sans maquillage. En cas d’empêchement, prévenez-moi au moins 24 heures à l’avance au {telephone}.\n\nÀ bientôt,\nSkin Glow Geneva",
  reminder_subject: "Votre rendez-vous chez Skin Glow",
  reminder: "Bonjour {prenom},\n\nPetit rappel de votre rendez-vous {date} à {heure} : {soin}.\n\n{adresse}\n\nEn cas d’empêchement, prévenez-moi dès que possible au {telephone}.\n\nÀ bientôt,\nSkin Glow Geneva",
};

export async function readSettings(): Promise<Settings> {
  // Les messages envoyés à la cliente nomment aussi les prestations ajoutées dans l'admin : leurs noms se lisent en même temps.
  const [row, soins] = await Promise.all([db.one<{ id: number; data: Partial<Settings> }>("settings", { id: 1 }), db.list<SoinRow>("soins").catch(() => [])]);
  inscrire(soins.flatMap((r) => (r.fiche ? [{ id: r.id, nom: r.fiche.nom }] : [])));
  return { ...DEFAULTS, ...(row?.data ?? {}) };
}

export type SoinPublic = Soin & Pick<SoinRow, "price" | "promo" | "promo_label" | "complement" | "cure" | "duration" | "visible" | "promo_until">;
const BASE: Record<string, Partial<SoinRow>> = { "korean-glass-skin": { price: 180, promo: 150, promo_label: "Promo de Noël", promo_until: "2026-12-25" }, nanoneedling: { visible: false } };

const VIDE = { price: null, promo: null, promo_label: "", promo_until: null, complement: null, cure: null, duration: null, visible: true };
const prixDe = (s: { price: number | null; promo: number | null }) => (s.price == null ? null : Number(s.promo ?? s.price));

/** Une prestation de l'admin prend la même forme que les soins du site ; ce qui n'a pas été écrit ne s'affiche pas. */
const ajoutee = (r: SoinRow, soins: Soin[]): Soin => {
  const f = r.fiche!, base = f.groupe === "cures" ? soins.find((s) => s.id === f.soin) : undefined;
  return {
    id: r.id, nom: f.nom, groupe: f.groupe, court: f.court, texte: f.texte, image: f.image || base?.image || "", pos: f.image ? "50% 50%" : (base?.pos ?? "50% 50%"),
    principe: base?.principe ?? "", pour: base?.pour ?? "", etapes: [], resultats: base?.resultats ?? [], rythme: "", apres: base?.apres ?? "", deconseille: base?.deconseille ?? "Signalez une grossesse, une allergie, une peau lésée ou un traitement en cours.",
    cible: Object.fromEntries(f.cible.map((m) => [m, 2])), intensif: f.intensif || base?.intensif, cheveux: base?.cheveux,
    ...(f.groupe === "cures" && { cure_de: { soin: base?.id ?? "", seances: f.seances ?? 3 } }),
  };
};

/**
 * Les prix qui en découlent d'autres : une cure se règle sur le soin répété, l'écart avec les séances à l'unité s'affiche
 * comme une économie, et un soin par zones prend le prix de sa zone la moins chère.
 */
function carteComplete(rows: Map<string, SoinRow>): SoinPublic[] {
  const plus = [...rows.values()].filter((r) => r.fiche && !r.fiche.archive).map((r) => ajoutee(r, SOINS));
  const bruts = [...SOINS, ...plus].map((s) => { const { fiche: _, ...r } = rows.get(s.id) ?? ({} as SoinRow); const x = { ...s, ...VIDE, ...BASE[s.id], ...r } as SoinPublic; return x.promo_until && x.promo_until < today() ? { ...x, promo: null, promo_label: "", promo_until: null } : x; });
  const deja = new Set(bruts.map((s) => s.id));
  const auto = bruts.filter((s) => s.cure != null && !s.cure_de && !s.zones && !deja.has(`cure-${s.id}`)).map((s) => ({ ...s, ...cureDe(s), ...VIDE }));
  const tous = [...auto, ...bruts], par = new Map(tous.map((s) => [s.id, s]));
  const prix = tous.map((s) => {
    const parent = s.zone_de ? par.get(s.cure_de ? s.zone_de.replace(/^cure-/, "") : s.zone_de) : undefined, ouvert = parent?.visible ?? true;
    if (!s.cure_de) return { ...s, visible: s.visible && ouvert };
    const b = par.get(s.cure_de.soin), perso = Boolean(rows.get(s.id)?.fiche);
    if (s.zones) return { ...s, ...VIDE, visible: b?.visible ?? true };
    const p = perso ? prixDe(s) : b?.cure == null ? null : Number(b.cure), unite = b ? (Number(b.price ?? 0)) * s.cure_de.seances : 0;
    return { ...s, ...VIDE, duration: s.duration ?? b?.duration ?? null, visible: (perso ? s.visible : (b?.visible ?? false) && p != null) && ouvert, price: p == null ? null : Math.max(p, unite), promo: p != null && unite > p ? p : null, promo_label: `les ${s.cure_de.seances} séances` };
  });
  return prix.map((s) => {
    if (!s.zones) return s;
    const p = prix.filter((z) => z.zone_de === s.id && z.visible).map(prixDe).filter((x) => x != null);
    return { ...s, price: p.length ? Math.min(...p) : null, promo: null, promo_label: "", complement: null, cure: null, visible: s.visible && (!s.cure_de || p.length > 0) };
  });
}

/** La carte entière, soins masqués compris. Enregistre aussi les noms des prestations ajoutées, même retirées depuis. */
export async function readSoins(): Promise<SoinPublic[]> {
  const rows = await db.list<SoinRow>("soins"), tous = carteComplete(new Map(rows.map((r) => [r.id, r])));
  inscrire([...rows.flatMap((r) => (r.fiche ? [{ id: r.id, nom: r.fiche.nom }] : [])), ...tous]);
  return tous;
}

const cached = unstable_cache(async () => {
  const settings = await readSettings(), soins = await readSoins(), rows = await db.list<SoinRow>("soins");
  return { settings, soins: soins.filter((s) => s.visible), autres: [...soins.filter((s) => !s.visible), ...rows.flatMap((r) => (r.fiche?.archive ? [{ id: r.id, nom: r.fiche.nom }] : []))].map(({ id, nom }) => ({ id, nom })) };
}, ["public-v6"], { tags: ["public"], revalidate: 600 });

/** Ce que voit le public : jamais bloqué par la base. En démonstration, seules les valeurs réelles s'affichent. */
export async function publicData() {
  const fallback = { settings: DEFAULTS, soins: carteComplete(new Map()).filter((s) => s.visible), autres: [] as { id: string; nom: string }[] };
  if (DEMO) return fallback;
  try { const d = await cached(); inscrire([...d.autres, ...d.soins]); return d; } catch (e) { console.error("public data", e); return fallback; }
}
export const refreshPublic = () => revalidateTag("public", { expire: 0 });

export { address } from "./address";
export const tel = (s: Settings) => `tel:${s.phone.replace(/\s/g, "")}`;
export const whatsapp = (s: Settings, text?: string) => `https://wa.me/${s.phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const instagram = (s: Settings) => `https://www.instagram.com/${s.instagram}/`;
