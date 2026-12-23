"use client";
import { useRef } from "react";

export function Rail({ title, children }: { title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const go = (d: number) => { const el = ref.current; if (el) el.scrollBy({ left: d * (el.firstElementChild!.clientWidth + 24), behavior: "smooth" }); };
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <h2 className="t2">{title}</h2>
        <div className="hidden gap-3 sm:flex">
          {[-1, 1].map((d) => (
            <button key={d} type="button" onClick={() => go(d)} className="pick size-12 !rounded-full">
              <span className="sr-only">{d < 0 ? "Soins précédents" : "Soins suivants"}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg>
            </button>
          ))}
        </div>
      </div>
      <ul ref={ref} className="rail">{children}</ul>
    </>
  );
}
