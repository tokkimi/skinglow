/** Photos d'ambiance haute définition, libres de droits (Pexels et Unsplash), servies par le site lui-même. */
const u = (id: string) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=90&w=3840&fit=max`;
const p = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=3840`;

export const CABINET = u("1659417281281-41b32f7bb7c9");
/** Cliente de Skin Glow, photo du compte Instagram du cabinet. */
export const GLASS = "/photos/glass-skin-cliente.jpg";
export const SCANNER = "/photos/skin-scanner.jpg";
export const AMBIANCE = {
  lumiere: "/photos/luminotherapie.jpg",
  produits: u("1793539267093-8f8e0df6ee11"),
  cabine: "/photos/cabinet.jpg",
};

/** Les photos des soins fournies par Skin Glow. `pos` : point gardé au centre du cadre. */
export const PHOTOS = {
  "korean-glass-skin": { src: "/photos/korean-glass-skin.jpg", pos: "50% 42%" },
  "hydraskin": { src: "/photos/hydraskin.jpg", pos: "50% 58%" },
  "skin-glow-signature": { src: "/photos/hydraneedling.jpg", pos: "50% 38%" },
  "microneedling": { src: "/photos/microneedling.jpg", pos: "50% 46%" },
  "cure-microneedling": { src: "/photos/microneedling.jpg", pos: "50% 46%" },
  "cure-biorepeel": { src: "/photos/biorepeel.jpg", pos: "50% 35%" },
  "cure-skin-glow-hair-restore": { src: "/photos/hair-restore.jpg", pos: "50% 38%" },
  "nanoneedling": { src: "/photos/nanoneedling.jpg", pos: "50% 45%" },
  // Le produit lui-même, détouré sur fond blanc. La photo du soin est sur sa page.
  biorepeel: { src: "/produits/biorepeel.webp", pos: "50% 50%", soin: "/photos/biorepeel.jpg" },
  "dermaplaning": { src: "/photos/dermaplaning.jpg", pos: "50% 36%" },
  "microkystes": { src: "/photos/microkystes.jpg", pos: "50% 50%" },
  "drainage-lymphatique": { src: "/photos/drainage-lymphatique.jpg", pos: "50% 42%" },
  "hydralips": { src: "/photos/hydralips.jpg", pos: "50% 30%" },
  "cure-peeling-corps": { src: "/photos/peeling-corps.jpg", pos: "50% 48%" },
  "peeling-corps": { src: "/photos/peeling-corps.jpg", pos: "50% 48%" },
  "skin-glow-hair-restore": { src: "/photos/hair-restore.jpg", pos: "50% 38%" },
} as const;
