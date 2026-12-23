/** Photos libres de droits (licence Unsplash), servies et mises en cache par le site lui-même. */
const u = (id: string) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=85&w=2200&fit=max`;

export const HERO = u("1643932919088-53349a7c3385");
export const CABINET = u("1659417281281-41b32f7bb7c9");
/** Une photo différente par soin, tirée des visuels du cabinet. */
const v = (nom: string, pos = "50% 50%") => ({ src: `/soins/${nom}.webp`, pos });
export const PHOTOS = {
  "korean-glass-skin": v("korean-glass-skin"),
  hydraskin: v("hydraskin", "35% 50%"),
  hydraneedling: v("hydraneedling", "35% 50%"),
  microneedling: v("microneedling"),
  nanoneedling: v("nanoneedling"),
  biorepeel: v("biorepeel"),
  dermaplaning: v("dermaplaning"),
  microkystes: v("biorepeel-soin"),
  "drainage-lymphatique": v("drainage", "22% 50%"),
  hydralips: v("hydralips"),
  "peeling-corps": { src: u("1651740895859-cfb21af2f62a"), pos: "50% 45%" },
} as const;
