import type { Metadata } from "next";
import { ScanPanel } from "@/components/site/scan-panel";
import { SkinScanner } from "@/components/skin-scanner";
import { publicData } from "@/lib/settings";

export const revalidate = 600;
export const metadata: Metadata = { title: "Skin Scanner", description: "Analysez votre peau en une photo : treize points observés et les soins Skin Glow qui y répondent. Gratuit, sans inscription." };

export default async function ScannerPage() {
  const { soins } = await publicData();
  return (
    <SkinScanner visible={soins.map((s) => s.id)} aside={<ScanPanel />}>
      <h1 className="t1">Regardez votre peau de plus près.</h1>
      <p className="lead mt-5">Une photo sans maquillage, en lumière naturelle. Treize points sont observés, puis reliés aux soins du cabinet.</p>
    </SkinScanner>
  );
}
