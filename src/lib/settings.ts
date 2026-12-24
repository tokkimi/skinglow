import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { db, DEMO, type SoinRow } from "./db";
import { SOINS, type Soin } from "@/content/soins";

export type Hours = ({ from: string; to: string } | null)[];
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
  const row = await db.one<{ id: number; data: Partial<Settings> }>("settings", { id: 1 });
  return { ...DEFAULTS, ...(row?.data ?? {}) };
}

export type SoinPublic = Soin & Pick<SoinRow, "price" | "promo" | "promo_label" | "complement" | "cure" | "duration" | "visible">;
const BASE: Record<string, Partial<SoinRow>> = { "korean-glass-skin": { price: 180, promo: 150, promo_label: "Promo de Noël" } };

const VIDE = { price: null, promo: null, promo_label: "", complement: null, cure: null, duration: null, visible: true };
/** Une cure prend son prix sur le soin répété ; l'écart avec les séances à l'unité s'affiche comme une économie. */
const cures = (list: SoinPublic[]) => list.map((s) => {
  const b = s.cure_de && list.find((x) => x.id === s.cure_de!.soin);
  if (!b) return s;
  const prix = b.cure == null ? null : Number(b.cure), unite = b.price == null ? 0 : Number(b.price) * s.cure_de!.seances;
  return { ...s, ...VIDE, duration: b.duration, visible: b.visible && prix != null, price: prix == null ? null : Math.max(prix, unite), promo: prix != null && unite > prix ? prix : null, promo_label: "les 3 séances" };
});

export async function readSoins(): Promise<SoinPublic[]> {
  const rows = new Map((await db.list<SoinRow>("soins")).map((r) => [r.id, r]));
  return cures(SOINS.map((s) => ({ ...s, ...VIDE, ...BASE[s.id], ...rows.get(s.id) })));
}

const cached = unstable_cache(async () => ({ settings: await readSettings(), soins: (await readSoins()).filter((s) => s.visible) }), ["public"], { tags: ["public"], revalidate: 600 });

/** Ce que voit le public : jamais bloqué par la base. En démonstration, seules les valeurs réelles s'affichent. */
export async function publicData() {
  const fallback = { settings: DEFAULTS, soins: cures(SOINS.map((s) => ({ ...s, ...VIDE, ...BASE[s.id] })) as SoinPublic[]).filter((s) => s.visible) };
  if (DEMO) return fallback;
  try { return await cached(); } catch (e) { console.error("public data", e); return fallback; }
}
export const refreshPublic = () => revalidateTag("public", { expire: 0 });

export { address } from "./address";
export const tel = (s: Settings) => `tel:${s.phone.replace(/\s/g, "")}`;
export const whatsapp = (s: Settings, text?: string) => `https://wa.me/${s.phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const instagram = (s: Settings) => `https://www.instagram.com/${s.instagram}/`;
