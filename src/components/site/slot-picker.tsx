"use client";
import { useMemo, useRef, useState } from "react";
import { longDay, weekday } from "@/lib/dates";
import type { Hours } from "@/lib/settings";
import { openDays } from "@/lib/slots";
import { Arrow } from "./icons";

type Me = { first_name: string; last_name: string; email: string; phone: string; remind_by: "whatsapp" | "email" };
export type Agenda = { hours: Hours; sure: boolean; step: number; busy: { starts_at: string | null; duration: number }[]; address: string; street: boolean; offline: boolean; whatsapp: string; me: Me | null };
const MOIS = new Intl.DateTimeFormat("fr-CH", { month: "long", year: "numeric", timeZone: "UTC" });
export const heures = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`);

/** L'agenda est lu d'avance, pour s'afficher dès l'ouverture de la pop-up, puis rafraîchi derrière. */
let last: { data: Agenda; at: number } | null = null, flying: Promise<Agenda> | null = null;
export function readAgenda(): Promise<Agenda> {
  return (flying ??= fetch("/api/agenda", { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Agenda>; }).then((data) => { last = { data, at: Date.now() }; return data; }).finally(() => { flying = null; }));
}
export const cachedAgenda = () => (last && Date.now() - last.at < 300_000 ? last.data : null);

/** Mois, jours et heures libres pour une durée donnée. */
export function SlotPicker({ data, duration, day, time, onDay, onTime }: { data: Agenda; duration: number; day: string; time: string; onDay: (d: string) => void; onTime: (t: string) => void }) {
  const [shown, setShown] = useState("");
  const hoursRef = useRef<HTMLDivElement>(null);
  const days = useMemo(() => openDays(data.hours, data.step, duration, data.busy), [data, duration]);
  const byDay = useMemo(() => new Map(days.map((d) => [d.day, d.slots])), [days]);
  const months = useMemo(() => [...new Set(days.map((d) => d.day.slice(0, 7)))], [days]);
  // On ouvre sur le premier mois où il reste de la place.
  const month = shown || (days.find((d) => d.slots.length)?.day ?? days[0]?.day ?? "2026-01").slice(0, 7), at = months.indexOf(month);
  const turn = (n: number) => { setShown(months[at + n]); if (day && day.slice(0, 7) !== months[at + n]) onDay(""); };
  const slots = byDay.get(day) ?? [], full = days.length > 0 && !days.some((d) => d.slots.length);
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <button type="button" aria-label="Mois précédent" disabled={at <= 0} onClick={() => turn(-1)} className="pick size-11 !rounded-full"><Arrow back /></button>
        <h3 className="t3 first-letter:uppercase" aria-live="polite">{MOIS.format(new Date(`${month}-01T12:00Z`))}</h3>
        <button type="button" aria-label="Mois suivant" disabled={at >= months.length - 1} onClick={() => turn(1)} className="pick size-11 !rounded-full"><Arrow /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-[0.75rem] text-muted" aria-hidden="true">{["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((d) => <span key={d} className="pb-2">{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: weekday(`${month}-01`) }, (_, i) => <span key={i} />)}
        {Array.from({ length: new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`).map((d, i) => (
          <button key={d} type="button" aria-pressed={day === d} aria-label={longDay(d)} disabled={!byDay.get(d)?.length} onClick={() => { onDay(d); requestAnimationFrame(() => hoursRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })); }}
            className="mx-auto grid aspect-square w-[88%] max-w-10 place-items-center rounded-full tabular-nums disabled:text-line-strong aria-pressed:text-cocoa aria-pressed:shadow-[var(--in-sm),inset_0_0_0_1.5px_var(--cocoa)] [&:not(:disabled):not([aria-pressed=true])]:shadow-[var(--up-sm)]">{i + 1}</button>
        ))}
      </div>
      {full && <p className="mt-5 text-center">Aucune plage de {heures(duration)} n’est libre d’un seul tenant. Essayez avec moins de soins, ou écrivez à Skin Glow.</p>}
      {day && (
        <div ref={hoursRef} className="mt-6" aria-live="polite">
          <h3 className="t3 text-center first-letter:uppercase">{longDay(day)}</h3>
          <div className={`mt-4 grid gap-3 grid-cols-4`}>{slots.map((k) => <button key={k} type="button" aria-pressed={time === k} onClick={() => onTime(k)} className="pick h-11 !rounded-full px-1 text-[0.8125rem] tabular-nums">{k}</button>)}</div>
        </div>
      )}
    </>
  );
}
