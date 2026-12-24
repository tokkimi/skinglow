import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const MAP = "https://tile.openstreetmap.org";

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // Tant que le site n'est pas officiellement lancé, il reste hors des moteurs de recherche.
  ...(process.env.SITE_INDEXABLE === "1" ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // 'wasm-unsafe-eval' : suivi du visage MediaPipe, exécuté sur l'appareil.
      `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob: ${MAP}`,
      // Plans de Genève et de bougie du fond de l'accueil (Pexels, licence libre), rituels publiés par le cabinet (Instagram).
      "media-src 'self' blob: https://videos.pexels.com",
      "frame-src https://www.instagram.com",
      "font-src 'self' data:",
      `connect-src 'self'`,
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" }, { protocol: "https", hostname: "images.pexels.com", pathname: "/photos/**" }], qualities: [90], minimumCacheTTL: 2678400, formats: ["image/avif", "image/webp"] },
  turbopack: { root: __dirname },
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: { "/**": ["./supabase/schema.sql", "./node_modules/@electric-sql/pglite/dist/*", "./assets/pdf/*"] },
  // Une seule adresse officielle. Les anciennes y mènent, liens de rendez-vous compris. /api reste joignable : les tâches planifiées ne suivent pas les redirections.
  async redirects() {
    const soins = [{ source: "/soins/nanoneedling", destination: "/soins/skin-glow-signature", permanent: false }, { source: "/soins/hydraneedling", destination: "/soins/skin-glow-signature", permanent: true }];
    const site = process.env.SITE_URL;
    if (!site || process.env.VERCEL_ENV !== "production") return soins;
    return [...soins, ...["skinglow-tau.vercel.app", "skinglow-tokkimis-projects.vercel.app"].map((value) => ({ source: "/:path((?!api/).*)", has: [{ type: "host" as const, value }], destination: `${site}/:path`, permanent: true }))];
  },
  async headers() {
    return [
      { source: "/(.*)", headers: security },
      // L'admin, l'espace client et les liens de rendez-vous restent hors des moteurs de recherche, même après le lancement.
      { source: "/(admin|rdv|mon-espace|api|documents)/:reste*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/video/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      { source: "/face-model/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default nextConfig;
