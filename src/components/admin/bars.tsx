"use client";
import { useState } from "react";
import { amount } from "@/lib/dates";

export type Bar = { label: string; full: string; values: number[] };
const COLORS = ["#9c4f22", "#1b88b6"];
const nice = (m: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(m, 1))); return [1, 2, 4, 5, 10].map((k) => k * p).find((v) => v >= m) ?? 10 * p; };
const f = amount;

/** Histogramme sobre : survol, clavier et tableau équivalent. */
export function Bars({ data, series, unit = "", title }: { data: Bar[]; series: string[]; unit?: string; title: string }) {
  const [at, setAt] = useState<number | null>(null);
  const max = nice(Math.max(1, ...data.flatMap((d) => d.values)));
  const every = Math.ceil(data.length / 6);
  const d = at == null ? null : data[at];
  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="font-medium">{title}</span>
        <span className="min-h-6 text-[0.8125rem] tabular-nums text-ink-soft" aria-live="polite">{d ? `${d.full} : ${d.values.map((v, i) => `${f(v)}${unit}${series[i] ? ` ${series[i]}` : ""}`).join(", ")}` : ""}</span>
      </figcaption>
      {series.length > 1 && <div className="mt-2 flex gap-5 text-sm text-ink-soft">{series.map((s, i) => <span key={s} className="flex items-center gap-2"><span className="size-2.5 rounded-[3px]" style={{ background: COLORS[i] }} />{s}</span>)}</div>}
      <div className="relative mt-4 h-52" onPointerLeave={() => setAt(null)}>
        {[1, 0.5].map((k) => <div key={k} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${k * 100}%` }}><span className="absolute -top-2.5 right-0 bg-bg pl-2 text-xs tabular-nums text-muted">{f(max * k)}</span></div>)}
        <div className="absolute inset-0 flex items-end border-b border-line-strong pr-12">
          {data.map((b, i) => (
            <button key={b.full} type="button" aria-label={`${b.full} : ${b.values.map((v, j) => `${f(v)}${unit} ${series[j]}`).join(", ")}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => setAt(i)}
              className={`flex h-full min-w-0 flex-1 cursor-default items-end justify-center gap-[2px] rounded-t-md px-[1px] ${at === i ? "bg-sand/60" : ""}`}>
              {b.values.map((v, j) => <span key={j} className="block w-full max-w-[18px] rounded-t-[4px]" style={{ height: `${(v / max) * 100}%`, minHeight: v ? 2 : 0, background: COLORS[j] }} />)}
            </button>
          ))}
        </div>
      </div>
      <div className="flex pr-12 text-xs text-muted" aria-hidden="true">{data.map((b, i) => <span key={b.full} className="relative h-6 min-w-0 flex-1">{i % every === 0 && <span className="absolute left-1/2 top-1.5 -translate-x-1/2 whitespace-nowrap">{b.label}</span>}</span>)}</div>
      <details className="mt-3 text-sm"><summary className="link w-fit text-muted">Voir le tableau</summary>
        <div className="mt-3 max-h-64 overflow-auto"><table className="w-full tabular-nums"><thead><tr className="text-left text-muted"><th className="py-1 font-normal">Période</th>{series.map((s) => <th key={s} className="py-1 text-right font-normal">{s}</th>)}</tr></thead><tbody>{data.map((b) => <tr key={b.full} className="border-t border-line"><td className="py-1">{b.full}</td>{b.values.map((v, j) => <td key={j} className="py-1 text-right">{f(v)}{unit}</td>)}</tr>)}</tbody></table></div>
      </details>
    </figure>
  );
}
