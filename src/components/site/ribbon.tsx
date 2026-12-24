"use client";
import { useEffect, useRef } from "react";
import { Arrow } from "./icons";
import { Photo } from "./photo";
import { SoinLink, useSoins } from "./soins-provider";

const SPEED = 34; // pixels par seconde

/** Ruban des soins : défile sans fin, se laisse faire au doigt, à la souris et aux flèches. */
export function Ribbon() {
  const { soins: tous, opened } = useSoins();
  const soins = tous.filter((s) => !s.cure_de && !s.zone_de);
  const ref = useRef<HTMLUListElement>(null);
  const hold = useRef(0), hover = useRef(false), stop = useRef(false), moved = useRef(false);
  stop.current = opened;

  useEffect(() => {
    const el = ref.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const items = [...el.children] as HTMLElement[], imgs = items.map((i) => i.querySelector("img")!);
    let W = 0, at: number[] = [], w = 0, pos = 0, last = 0, seen = -1, raf = 0, visible = false;
    const measure = () => { W = items[items.length / 3].offsetLeft - items[0].offsetLeft; at = items.map((i) => i.offsetLeft); w = items[0].offsetWidth; if (el.scrollLeft < 2) el.scrollLeft = W; pos = el.scrollLeft; seen = -1; };
    const frame = (t: number) => {
      raf = visible ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(50, t - last); last = t;
      if (Math.abs(el.scrollLeft - pos) > 1.5) pos = el.scrollLeft;
      if (!still.matches && !hover.current && !stop.current && t > hold.current) {
        if (pos >= 2 * W) pos -= W; else if (pos < W * 0.5) pos += W;
        pos += (SPEED * dt) / 1000;
        el.scrollLeft = pos;
      }
      if (Math.abs(pos - seen) < 0.2) return;
      seen = pos;
      // Chaque photo glisse un peu moins vite que son cadre.
      const mid = pos + el.clientWidth / 2;
      for (let i = 0; i < items.length; i++) { const d = (at[i] + w / 2 - mid) / el.clientWidth; if (Math.abs(d) < 0.9) imgs[i].style.transform = `translate3d(${(-d * 5).toFixed(2)}%,0,0) scale(1.1)`; }
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } });
    const ro = new ResizeObserver(measure);
    measure(); io.observe(el); ro.observe(el);
    const wait = () => { hold.current = performance.now() + 2200; };
    el.addEventListener("touchmove", wait, { passive: true }); el.addEventListener("touchend", wait, { passive: true }); el.addEventListener("wheel", wait, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, []);

  const drag = useRef<{ x: number; left: number } | null>(null);
  const go = (d: number) => {
    const el = ref.current!, step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft, W = step * soins.length;
    if (el.scrollLeft < step * 2) el.scrollLeft += W; else if (el.scrollLeft > 2 * W) el.scrollLeft -= W;
    hold.current = performance.now() + 3500;
    el.scrollBy({ left: d * step, behavior: "smooth" });
  };
  return (
    <div>
      <ul
        ref={ref} className="ribbon" aria-label="Les soins"
        onPointerEnter={(e) => { if (e.pointerType === "mouse") hover.current = true; }} onPointerLeave={() => { hover.current = false; drag.current = null; }}
        onFocus={(e) => { if (e.target.matches(":focus-visible")) hover.current = true; }} onBlur={() => { hover.current = false; }}
        onPointerDown={(e) => { moved.current = false; if (e.pointerType === "mouse" && e.button === 0) drag.current = { x: e.clientX, left: ref.current!.scrollLeft }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; if (Math.abs(e.clientX - d.x) > 6) moved.current = true; if (moved.current) ref.current!.scrollLeft = d.left - (e.clientX - d.x); }}
        onPointerUp={() => { drag.current = null; }}
        onClickCapture={(e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } }}
        onDragStart={(e) => e.preventDefault()}
      >
        {[0, 1, 2].flatMap((k) => soins.map((s) => (
          <li key={`${k}-${s.id}`} aria-hidden={k !== 1 || undefined}>
            <SoinLink id={s.id} tabIndex={k !== 1 ? -1 : undefined} className="up block p-2.5">
              <span className="block aspect-square overflow-hidden rounded-[1.3rem]"><Photo src={s.image} pos={s.pos} sizes="(min-width: 1024px) 24vw, (min-width: 768px) 32vw, 48vw" className="h-full w-full scale-[1.1]" /></span>
              <span className="grid h-16 place-items-center px-2 text-center font-title text-[1rem] leading-tight">{s.nom}</span>
            </SoinLink>
          </li>
        )))}
      </ul>
      <div className="mt-2 flex justify-center gap-5">
        {[-1, 1].map((d) => <button key={d} type="button" onClick={() => go(d)} aria-label={d < 0 ? "Soins précédents" : "Soins suivants"} className="pick size-14 !rounded-full"><Arrow back={d < 0} /></button>)}
      </div>
    </div>
  );
}
