"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Garde tous les appareils à jour : relecture au retour sur la page, puis toutes les 20 secondes. Jamais pendant qu'une fenêtre est ouverte. */
export function Sync() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const refresh = () => { if (document.visibilityState !== "visible" || document.querySelector("dialog[open]") || Date.now() - last < 3000) return; last = Date.now(); router.refresh(); };
    const timer = setInterval(refresh, 20_000);
    addEventListener("focus", refresh); addEventListener("pageshow", refresh); addEventListener("online", refresh); document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); removeEventListener("focus", refresh); removeEventListener("pageshow", refresh); removeEventListener("online", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [router]);
  return null;
}
