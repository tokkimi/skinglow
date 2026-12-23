/** Vraies photos haute définition, libres de droits (Pexels et Unsplash), servies par le site lui-même. */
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

/** Une photo différente par soin. `pos` : point gardé au centre du cadre. */
export const PHOTOS = {
  "korean-glass-skin": { src: p(6543563), pos: "50% 38%" },
  hydraskin: { src: p(36930299), pos: "50% 48%" },
  hydraneedling: { src: p(29648627), pos: "50% 40%" },
  microneedling: { src: p(39303923), pos: "50% 58%" },
  nanoneedling: { src: p(29648626), pos: "50% 45%" },
  // Le produit lui-même, détouré sur fond blanc.
  biorepeel: { src: "/biorepeel.webp", pos: "50% 50%" },
  dermaplaning: { src: p(36497924), pos: "52% 50%" },
  microkystes: { src: p(5069423), pos: "50% 48%" },
  "drainage-lymphatique": { src: p(9335966), pos: "50% 55%" },
  hydralips: { src: p(7290085), pos: "50% 58%" },
  "peeling-corps": { src: u("1651740895859-cfb21af2f62a"), pos: "50% 45%" },
} as const;
