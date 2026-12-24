import type { Metadata } from "next";
import { SkinScanner } from "@/components/skin-scanner";
import { publicData } from "@/lib/settings";

export const revalidate = 600;
export const metadata: Metadata = { title: "Skin Scanner, analyse de peau en ligne", description: "Analysez votre peau en une photo : treize points observés et les soins Skin Glow qui y répondent. Gratuit, sans inscription.", alternates: { canonical: "/skin-scanner" } };

export default async function ScannerPage() {
  return <SkinScanner />;
}
