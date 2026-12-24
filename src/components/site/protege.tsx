"use client";
import { useEffect } from "react";

const VISUEL = "img, video, picture, figure, svg[role='img'], .photo-nette, .circadia, [data-visuel]";

/** Décourage la copie des photos et du logo : ni clic droit, ni glisser vers le bureau, ni copie. L'appui long sur téléphone se bloque en CSS (globals.css). Les textes et les liens restent utilisables. */
export function Protege() {
  useEffect(() => {
    const sur = (e: Event) => { const t = e.target; return t instanceof Element && Boolean(t.closest(VISUEL) || t.closest("a, button")?.querySelector("img, video")); };
    const bloque = (e: Event) => { if (sur(e)) e.preventDefault(); };
    document.addEventListener("contextmenu", bloque); document.addEventListener("dragstart", bloque);
    return () => { document.removeEventListener("contextmenu", bloque); document.removeEventListener("dragstart", bloque); };
  }, []);
  return null;
}
