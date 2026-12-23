import type { Metadata } from "next";
import { Catalogue } from "@/components/site/catalogue";
import { Photo } from "@/components/site/photo";
import { CABINET } from "@/content/photos";

export const revalidate = 600;
export const metadata: Metadata = { title: "Les soins", description: "Korean Glass Skin, Hydraskin, microneedling, nanoneedling, peeling BioRePeel, dermaplaning, drainage lymphatique, Hydralips : les soins de Skin Glow à Genève." };

export default function Soins() {
  return (
    <>
      <div className="h-[38vw] max-h-[24rem] min-h-[11rem] overflow-hidden bg-sand"><Photo src={CABINET} pos="50% 27%" sizes="100vw" eager className="h-full w-full" /></div>
      <Catalogue />
    </>
  );
}
