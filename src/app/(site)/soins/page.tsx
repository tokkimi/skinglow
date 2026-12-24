import type { Metadata } from "next";
import { Catalogue } from "@/components/site/catalogue";
import { Photo } from "@/components/site/photo";
import { CABINET } from "@/content/photos";

export const revalidate = 600;
export const metadata: Metadata = { title: "Soins du visage à Genève", description: "Korean Glass Skin, Hydraskin, microneedling, BioRePeel, dermaplaning, drainage lymphatique : tous les soins de Skin Glow à Chêne-Bourg, avec tarifs et durées.", alternates: { canonical: "/soins" } };

export default function Soins() {
  return (
    <>
      <div className="h-[38vw] max-h-[24rem] min-h-[11rem] overflow-hidden bg-sand"><Photo src={CABINET} pos="50% 27%" sizes="100vw" eager className="h-full w-full" /></div>
      <Catalogue />
    </>
  );
}
