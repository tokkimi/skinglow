import type { MetadataRoute } from "next";
import { OUVERT, SITE } from "@/lib/site";

/** Tant que le site n'est pas ouvert, l'en-tête « noindex » (next.config.ts) le garde hors de Google : il faut laisser lire les pages pour qu'il soit vu. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/"] }, ...(OUVERT && { sitemap: `${SITE}/sitemap.xml` }) };
}
