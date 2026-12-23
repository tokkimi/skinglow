import type { Metadata, Viewport } from "next";
import "@fontsource/gilda-display/400.css";
import "./globals.css";

const base = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const description = "Soins du visage à Chêne-Bourg, Genève : Korean Glass Skin, Hydraskin, microneedling, peeling BioRePeel. Analyse de peau en ligne et prise de rendez-vous.";

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: "Skin Glow Geneva, soins du visage à Genève", template: "%s | Skin Glow Geneva" },
  description,
  openGraph: { type: "website", locale: "fr_CH", siteName: "Skin Glow Geneva", description, images: [{ url: "/partage-skin-glow.png", width: 1200, height: 630, alt: "Skin Glow Geneva" }] },
  twitter: { card: "summary_large_image", images: ["/partage-skin-glow.png"] },
  appleWebApp: { title: "Skin Glow", capable: false },
  icons: { icon: [{ url: "/favicon.ico", sizes: "16x16 32x32 48x48" }, { url: "/favicon-skin-glow.png", type: "image/png", sizes: "96x96" }], apple: { url: "/apple-touch-icon.png", sizes: "180x180" } },
};
export const viewport: Viewport = { themeColor: "#f7f6f4", viewportFit: "cover" };

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
