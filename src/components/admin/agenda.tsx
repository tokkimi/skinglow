"use client";
import { useMemo, useState } from "react";
import { noms } from "@/content/soins";
import { addDays, dayOf, longDay, timeOf, weekday } from "@/lib/dates";
import type { Appointment, Client } from "@/lib/db";
import type { Settings } from "@/lib/settings";
import { Arrow } from "../site/icons";
import { AppointmentForm, type SoinLite } from "./appointment-form";
import { ChangeNote, Sheet, STATUS } from "./appointment-row";
import { unblockTime } from "@/app/admin/actions";
import { BlockForm } from "./block-form";
import { Confirm, Modal } from "./ui";

type G = { id: string; title: string; starts_at: string; duration: number; day: boolean; ours: boolean };
const until = (g: G) => new Date(Date.parse(g.starts_at) + g.duration * 60_000 - 1);
const covers = (g: G, d: string) => dayOf(g.starts_at) <= d && d <= dayOf(until(g));
const hours = (g: G, d: string) => { const a = dayOf(g.starts_at) === d, b = dayOf(until(g)) === d; return g.day || (!a && !b) ? "Journée" : `${a ? timeOf(g.starts_at) : "00:00"} à ${b ? timeOf(new Date(until(g).getTime() + 1)) : "24:00"}`; };
const MOIS = new Intl.DateTimeFormat("fr-CH", { month: "long", year: "numeric", timeZone: "UTC" });
const off = (a: Appointment) => a.status === "annule" || a.status === "absent";

/** L'agenda du cabinet : le mois, puis les rendez-vous du jour choisi, tous ouvrables. */
export function Agenda({ appts, google, today, first, linked, ...p }: { linked: boolean; appts: Appointment[]; google: G[]; today: string; first: string; clients: Client[]; soins: SoinLite[]; settings: Settings; canMail: boolean }) {
  const [day, setDay] = useState(first), [month, setMonth] = useState(first.slice(0, 7));
  const byDay = useMemo(() => { const m = new Map<string, Appointment[]>(); for (const a of appts) if (a.starts_at) { const d = dayOf(a.starts_at); m.set(d, [...(m.get(d) ?? []), a]); } for (const l of m.values()) l.sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!)); return m; }, [appts]);
  const names = useMemo(() => new Map(p.clients.map((c) => [c.id, c])), [p.clients]);
  const start = addDays(`${month}-01`, -weekday(`${month}-01`));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((_, i, a) => i < 35 || a[35].startsWith(month));
  const turn = (n: number) => { const m = addDays(`${month}-15`, n * 30).slice(0, 7); setMonth(m); setDay(today.startsWith(m) ? today : ([...byDay.keys()].filter((d) => d.startsWith(m)).sort()[0] ?? `${m}-01`)); };
  const list = byDay.get(day) ?? [], outside = google.filter((g) => covers(g, day));
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
      <section className="up self-start p-3 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label="Mois précédent" onClick={() => turn(-1)} className="pick size-11 !rounded-full"><Arrow back /></button>
          <h2 className="t3 text-center first-letter:uppercase" aria-live="polite">{MOIS.format(new Date(`${month}-01T12:00Z`))}</h2>
          <button type="button" aria-label="Mois suivant" onClick={() => turn(1)} className="pick size-11 !rounded-full"><Arrow /></button>
        </div>
        <div className="mt-4 grid grid-cols-7 text-center text-[0.75rem] text-muted" aria-hidden="true">{["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((d) => <span key={d} className="pb-2">{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-x-1.5 gap-y-1.5 lg:gap-2">
          {cells.map((d) => {
            const l = (byDay.get(d) ?? []).filter((a) => !off(a)), g = google.some((x) => covers(x, d));
            return (
              <button key={d} type="button" aria-pressed={day === d} aria-label={`${longDay(d)}, ${l.length} rendez-vous`} onClick={() => setDay(d)} className="group flex min-w-0 flex-col items-center py-1 tabular-nums lg:min-h-[6.6rem] lg:py-1.5">
                <span className={`relative grid aspect-square w-full max-w-[2.6rem] place-items-center rounded-full lg:max-w-[2.9rem] ${d.startsWith(month) ? "shadow-[var(--up-sm)]" : "text-line-strong"} ${d === today ? "font-bold text-cocoa" : ""} group-aria-pressed:text-cocoa group-aria-pressed:shadow-[var(--in-sm),inset_0_0_0_1.5px_var(--cocoa)]`}>
                  {Number(d.slice(8))}
                  {l.length > 0 && <span className="absolute -right-1 -top-1 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-cocoa px-1 text-[0.6875rem] font-normal text-white">{l.length}</span>}
                  {!l.length && g && <span className="absolute -bottom-0.5 size-1.5 rounded-full bg-line-strong" />}
                </span>
                <span className="hidden w-full min-w-0 text-center lg:block">{l.slice(0, 2).map((a) => <span key={a.id} className="mt-1 block truncate text-[0.75rem] leading-tight text-ink-soft"><b className="font-medium text-cocoa">{timeOf(a.starts_at!)}</b> {names.get(a.client_id)?.first_name}</span>)}{l.length > 2 && <span className="small block">et {l.length - 2} de plus</span>}</span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="up self-start p-6" aria-live="polite">
        <h2 className="t3 first-letter:uppercase">{longDay(day)}</h2>
        <ul className="mt-3 grid gap-3">
          {outside.map((g) => <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[1rem] bg-bg-soft px-4 py-3 text-[0.875rem] text-muted"><span>{hours(g, day)}, {g.title}</span>{g.ours && <Confirm id={g.id} ask="Rouvrir ces créneaux ?" action={unblockTime} className="link">Retirer</Confirm>}</li>)}
          {list.map((a) => {
            const c = names.get(a.client_id);
            return (
              <li key={a.id}>
                <Modal title="Rendez-vous" className={`flex w-full items-start gap-4 rounded-[1.15rem] p-4 text-left shadow-[var(--up-sm)] ${off(a) ? "opacity-55" : ""}`} label={<>
                  <span className="t3 shrink-0 tabular-nums">{timeOf(a.starts_at!)}</span>
                  <span className="min-w-0 grow"><span className="block font-medium">{c ? `${c.first_name} ${c.last_name}` : "Cliente supprimée"}</span><span className="block text-[0.8125rem] text-ink-soft">{noms(a.soins)}</span><span className={`block text-[0.8125rem] ${a.status === "demande" ? "font-medium text-cocoa" : "text-muted"}`}>{STATUS[a.status]}</span></span>
                  <span className="mt-1 shrink-0 text-muted"><Arrow /></span></>}>{(close) => <Sheet a={a} client={c} {...p} close={close} />}</Modal>
                <ChangeNote a={a} />
              </li>
            );
          })}
        </ul>
        {!list.length && !outside.length && <p className="mt-2 text-muted">Aucun rendez-vous ce jour-là.</p>}
        <div className="mt-5 flex flex-wrap gap-3"><Modal label="Ajouter ce jour-là" title="Nouveau rendez-vous" className="btn btn-sm">{(close) => <AppointmentForm day={day} clients={p.clients} soins={p.soins} onDone={close} />}</Modal>{linked && <Modal label="Bloquer" title="Bloquer un moment" className="btn btn-sm">{(close) => <BlockForm day={day} onDone={close} />}</Modal>}</div>
      </section>
    </div>
  );
}
