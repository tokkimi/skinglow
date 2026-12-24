import { Legal } from "@/components/site/legal";
import { address, publicData } from "@/lib/settings";
export const revalidate = 600;
export const metadata = { title: "Mentions légales", description: "Éditeur, hébergement et propriété intellectuelle du site Skin Glow Geneva.", alternates: { canonical: "/mentions-legales" } };
export default async function P() {
  const { settings: s } = await publicData();
  return <Legal title="Mentions légales" sections={[
    ["Éditeur du site", <p key="e">{s.legal_name || "Skin Glow Geneva"}<br />{address(s)}, Suisse<br />{s.ide && <>IDE : {s.ide}<br /></>}Téléphone : {s.phone}{s.email && <><br />E-mail : {s.email}</>}</p>],
    ["Hébergement", "Le site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis. Les données de rendez-vous sont conservées chez Supabase, dans un centre de données situé en Suisse."],
    ["Images", "Certaines images des soins sont des illustrations, dont une partie générée par intelligence artificielle. Elles montrent un geste ou une ambiance, pas un résultat garanti."],
    ["Propriété intellectuelle", "Le nom, le logo, les textes et la mise en page du site appartiennent à Skin Glow Geneva ou à ses partenaires. Toute reprise demande un accord écrit."],
    ["Plan", "Le plan du cabinet est fourni par OpenStreetMap et ses contributeurs."],
  ]} />;
}
