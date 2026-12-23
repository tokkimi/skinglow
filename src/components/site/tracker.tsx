"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function Tracker() {
  const path = usePathname();
  useEffect(() => {
    const host = document.referrer ? new URL(document.referrer).hostname.replace(/^(www|l|lm|m|out)\./, "") : "";
    const body = JSON.stringify({ path, ref: host === location.hostname.replace(/^www\./, "") ? "" : host });
    fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  }, [path]);
  return null;
}
