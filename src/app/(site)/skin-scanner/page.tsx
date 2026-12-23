import type { Metadata } from "next";
import { ScanVisual } from "@/components/site/scan-visual";
import { SkinScanner } from "@/components/skin-scanner";
import { publicData } from "@/lib/settings";

export const revalidate = 600;
export const metadata: Metadata = { title: "Skin Scanner", description: "Analysez votre peau en une photo : treize points observés et les soins Skin Glow qui y répondent. Gratuit, sans inscription." };

export default async function ScannerPage() {
  const { soins } = await publicData();
  return <SkinScanner visible={soins.map((s) => s.id)} aside={<ScanVisual tall />} />;
}
