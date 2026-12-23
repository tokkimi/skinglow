import { cn } from "@/lib/cn";
import type { Severity } from "@/lib/skin/engine";

/** Severity badge and gauge colours, in black and white: the more marked, the darker. */
export function severityBadgeClass(severity: Severity) {
  return cn(
    "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
    severity === "low" && "border-line bg-white text-muted",
    severity === "medium" && "border-ink/40 bg-white text-ink",
    severity === "attention" && "border-ink bg-ink text-white",
  );
}

export function scoreColor(score: number) {
  if (score >= 7) return "#45220f";
  return "#a48c7a";
}
