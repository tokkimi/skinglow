"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";

/** Plan clair, chargé seulement quand il arrive à l'écran. */
export function CabinetMap({ lat, lng, exact }: { lat: number; lng: number; exact: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let map: import("maplibre-gl").Map | undefined, gone = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      try {
        const lib = await import("maplibre-gl");
        if (gone) return;
        lib.setWorkerUrl("/carte/maplibre-gl-worker.mjs");
        map = new lib.Map({ container: el, style: "https://tiles.openfreemap.org/styles/positron", center: [lng, lat], zoom: exact ? 15.4 : 13.6, attributionControl: { compact: true }, cooperativeGestures: true, locale: { "CooperativeGesturesHandler.MobileHelpText": "Utilisez deux doigts pour déplacer le plan", "CooperativeGesturesHandler.WindowsHelpText": "Ctrl + molette pour zoomer", "CooperativeGesturesHandler.MacHelpText": "⌘ + molette pour zoomer" } });
        map.on("error", (x) => { console.warn("map", x.error?.message); if (!map?.isStyleLoaded()) setFailed(true); });
        map.on("load", () => setFailed(false));
        const pin = document.createElement("div");
        pin.style.cssText = exact ? "width:22px;height:22px;border-radius:50%;background:#45220f;box-shadow:0 0 0 7px rgba(255,255,255,.95),0 10px 24px rgba(69,34,15,.45)" : "width:150px;height:150px;border-radius:50%;background:rgba(69,34,15,.12);box-shadow:inset 0 0 0 1.5px rgba(69,34,15,.5)";
        new lib.Marker({ element: pin }).setLngLat([lng, lat]).addTo(map);
      } catch (err) { console.warn(err); setFailed(true); }
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => { gone = true; io.disconnect(); map?.remove(); };
  }, [lat, lng, exact]);
  return (
    <div className="relative aspect-[4/4.4] w-full overflow-hidden rounded-[1.15rem] bg-bg-soft">
      <div ref={ref} role="region" aria-label="Plan du cabinet Skin Glow à Chêne-Bourg" className={`!absolute inset-0 ${failed ? "invisible" : ""}`} />
      {failed && <p className="absolute inset-0 grid place-items-center p-8 text-center text-muted">Le plan ne s’affiche pas ici. L’itinéraire reste disponible ci-dessous.</p>}
    </div>
  );
}
