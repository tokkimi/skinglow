"use client";
import { useTransition } from "react";
import { markSeen } from "@/app/admin/actions";
export function SeenButton({ ids }: { ids: string[] }) {
  const [busy, go] = useTransition();
  return <button type="button" className="btn btn-xs" disabled={busy} onClick={() => go(() => markSeen(ids))}>C’est vu</button>;
}
