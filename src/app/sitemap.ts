import type { MetadataRoute } from "next";
import { carte } from "@/content/soins";
import { publicData } from "@/lib/settings";
import { SITE } from "@/lib/site";

export const revalidate = 600;
/** Les pages à trouver dans Google. Les prestations ajoutées dans l'admin y entrent d'elles-mêmes. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { soins } = await publicData();
  return [
    ...["/", "/soins", "/cures", "/skin-scanner", "/rendez-vous", "/contact"].map((p) => ({ url: `${SITE}${p}` })),
    ...carte(soins).map((s) => ({ url: `${SITE}/soins/${s.id}`, ...(s.image && { images: [new URL(s.image, SITE).href.replace(/&/g, "&amp;")] }) })),
    ...["/cgv", "/cgu", "/confidentialite", "/mentions-legales"].map((p) => ({ url: `${SITE}${p}` })),
  ];
}
