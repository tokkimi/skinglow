import type { MetadataRoute } from "next";

/** Raccourci sur l'écran d'accueil. Il s'ouvre dans le navigateur, où la personne est déjà connectée, et sur la page d'où il a été ajouté. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Skin Glow Geneva", short_name: "Skin Glow", lang: "fr", display: "browser", background_color: "#f7f6f4", theme_color: "#f7f6f4",
    icons: [192, 512].map((n) => ({ src: `/icone-skin-glow-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  };
}
