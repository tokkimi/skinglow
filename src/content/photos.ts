/** Photos d'ambiance haute définition, libres de droits (Pexels et Unsplash), servies par le site lui-même. */
const u = (id: string) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=90&w=3840&fit=max`;
const p = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=3840`;

export const HERO = u("1714636608872-048fc9231892");
export const CABINET = u("1659417281281-41b32f7bb7c9");
export const GLASS = p(7956137);
export const SCANNER = p(3762763);
export const AMBIANCE = {
  lumiere: p(5069612),
  produits: u("1793539267093-8f8e0df6ee11"),
  cabine: u("1797322596063-102b35b3b36a"),
};

/** Les photos des soins fournies par Skin Glow. `pos` : point gardé au centre du cadre. */
export const PHOTOS = {
  "korean-glass-skin": { src: "/photos/korean-glass-skin.jpg", pos: "50% 42%" },
  "hydraskin": { src: "/photos/hydraskin.jpg", pos: "50% 58%" },
  "hydraneedling": { src: "/photos/hydraneedling.jpg", pos: "50% 38%" },
  "microneedling": { src: "/photos/microneedling.jpg", pos: "50% 46%" },
  "nanoneedling": { src: "/photos/nanoneedling.jpg", pos: "50% 45%" },
  // Le produit lui-même, détouré sur fond blanc. La photo du soin est sur sa page.
  biorepeel: { src: "/produits/biorepeel.webp", pos: "50% 50%", soin: "/photos/biorepeel.jpg" },
  "dermaplaning": { src: "/photos/dermaplaning.jpg", pos: "50% 36%" },
  "microkystes": { src: "/photos/microkystes.jpg", pos: "50% 50%" },
  "drainage-lymphatique": { src: "/photos/drainage-lymphatique.jpg", pos: "50% 42%" },
  "hydralips": { src: "/photos/hydralips.jpg", pos: "50% 30%" },
  "peeling-corps": { src: "/photos/peeling-corps.jpg", pos: "50% 48%" },
} as const;
