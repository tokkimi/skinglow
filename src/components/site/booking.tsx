"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { book } from "@/app/(site)/rendez-vous/actions";
import { chf, longDay, weekday } from "@/lib/dates";
import type { Hours } from "@/lib/settings";
import { openDays } from "@/lib/slots";
import { Arrow, Close } from "./icons";
import { MAX_CART, useSoins } from "./soins-provider";

type Me = { first_name: string; last_name: string; email: string; phone: string; remind_by: "whatsapp" | "email" };
type Agenda = { hours: Hours; sure: boolean; step: number; busy: { starts_at: string | null; duration: number }[]; address: string; street: boolean; offline: boolean; whatsapp: string; me: Me | null };
const MOIS = new Intl.DateTimeFormat("fr-CH", { month: "long", year: "numeric", timeZone: "UTC" });

/** L'agenda est lu d'avance, pour s'afficher dès l'ouverture de la pop-up, puis rafraîchi derrière. */
let last: { data: Agenda; at: number } | null = null, flying: Promise<Agenda> | null = null;
export function readAgenda(): Promise<Agenda> {
  return (flying ??= fetch("/api/agenda", { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Agenda>; }).then((data) => { last = { data, at: Date.now() }; return data; }).finally(() => { flying = null; }));
}
export const heures = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`);

/** Le rendez-vous en trois écrans : l'agenda, les coordonnées, le merci. */
export function Booking({ initial, onClose }: { initial: string[]; onClose?: () => void }) {
  const { soins, booked } = useSoins();
  const [data, setData] = useState<Agenda | null>(() => (last && Date.now() - last.at < 300_000 ? last.data : null));
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState(initial.slice(0, MAX_CART));
  const [choose, setChoose] = useState(!initial.length);
  const [step, setStep] = useState<"agenda" | "vous" | "merci">("agenda");
  const [day, setDay] = useState("");
  const [shown, setShown] = useState("");
  const [time, setTime] = useState("");
  const [by, setBy] = useState<"whatsapp" | "email">("whatsapp");
  const [scan, setScan] = useState("");
  const [withScan, setWithScan] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, go] = useTransition();
  const top = useRef<HTMLDivElement>(null);
  const hoursRef = useRef<HTMLDivElement>(null);

  const load = () => readAgenda().then((d) => { setData(d); setFailed(false); return d; });
  useEffect(() => {
    void load().then((d) => d.me && setBy(d.me.remind_by)).catch(() => setFailed(true));
    try { setScan(sessionStorage.getItem("sg-scan") ?? ""); } catch {}
  }, []);
  useEffect(() => { top.current?.scrollIntoView({ block: "start" }); }, [step]);

  const list = picked.map((id) => soins.find((s) => s.id === id)).filter((s) => s != null);
  // Chaque soin compte pour sa durée réglée dans l'admin, une heure par défaut.
  const duration = Math.max(30, list.reduce((n, s) => n + (s.duration ?? 60), 0));
  const sure = data?.sure ?? false;
  const days = useMemo(() => (data ? openDays(data.hours, data.step, duration, data.busy) : []), [data, duration]);
  const byDay = useMemo(() => new Map(days.map((d) => [d.day, d.slots])), [days]);
  const months = useMemo(() => [...new Set(days.map((d) => d.day.slice(0, 7)))], [days]);
  // On ouvre sur le premier mois où il reste de la place.
  const month = shown || (days.find((d) => d.slots.length)?.day ?? days[0]?.day ?? "2026-01").slice(0, 7), at = months.indexOf(month);
  const turn = (n: number) => { setShown(months[at + n]); if (day.slice(0, 7) !== months[at + n]) { setDay(""); setTime(""); } };
  const slots = byDay.get(day) ?? [];
  const full = days.length > 0 && !days.some((d) => d.slots.length);
  const priced = list.length > 0 && list.every((s) => s.price != null);
  const total = list.reduce((n, s) => n + (s.promo ?? s.price ?? 0), 0);
  const alone = picked.includes("microneedling") && picked.length > 1;
  const when = `${longDay(day || "2026-01-01")} à ${time}`;
  const toggle = (id: string) => { setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id].slice(-MAX_CART)); setTime(""); };
  const names = list.map((s) => s.nom).join(", ");

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (data?.offline) {
      const text = `Bonjour, je souhaite prendre rendez-vous.\n\nSoins : ${names}\nQuand : ${when}\nNom : ${f.first_name} ${f.last_name}\nE-mail : ${f.email}\nTéléphone : ${f.phone}\nRappels : ${by === "email" ? "e-mail" : "WhatsApp"}${withScan && scan ? `\nSkin Scanner : ${scan}` : ""}`;
      window.open(`${data.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      return;
    }
    go(async () => {
      const r = await book({ soins: picked as never, day, time, first_name: f.first_name, last_name: f.last_name, email: f.email, phone: f.phone, remind_by: by, message: f.message ?? "", scan: withScan ? scan : "", website: f.website ?? "" }).catch(() => ({ ok: false as const, error: "La demande n’est pas partie. Vérifiez votre connexion et réessayez." }));
      if (r.ok) { setName(f.first_name.trim()); try { if (r.ref) sessionStorage.setItem("sg-ref", r.ref); } catch {} booked(picked); setStep("merci"); }
      else { setError(r.error); if (/créneau/.test(r.error)) { void load().catch(() => {}); setTime(""); setStep("agenda"); } }
    });
  };

  if (step === "merci")
    return (
      <div ref={top} className="px-6 pb-10 pt-2 text-center sm:px-10" role="status">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="Skin Glow Geneva" width={353} height={119} className="mx-auto h-auto w-36" />
        <h2 className="t2 mt-8">Merci {name}, votre rendez-vous est {sure ? "pris" : "demandé"}.</h2>
        <p className="mt-6 text-ink-soft">On se voit</p>
        <p className="t2 mt-1 !text-[1.45rem]">{when}</p>
        <p className="mt-3 text-ink-soft">{names}</p>
        <address className="in mx-auto mt-6 w-fit px-6 py-4 not-italic">Skin Glow Geneva<br />{data?.address}</address>
        <p className="small mx-auto mt-4 max-w-[22rem]">{sure ? "" : "Skin Glow vous confirme ce créneau rapidement. "}Votre rappel arrivera par {by === "email" ? "e-mail" : "WhatsApp"}.{data?.street ? "" : " L’adresse complète vous sera envoyée."}</p>
        <p className="t3 mt-6">À très vite !</p>
        <div className="mt-7 grid gap-3">
          <Link href="/mon-espace" onClick={onClose} className="btn">{data?.me ? "Voir mes rendez-vous" : "Créer mon espace"}</Link>
          {onClose && <button type="button" onClick={onClose} className="link mx-auto text-muted">Fermer</button>}
        </div>
      </div>
    );

  return (
    <div ref={top} className="px-5 pb-8 pt-2 sm:px-9">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="Skin Glow Geneva" width={353} height={119} className="mx-auto h-auto w-24" />
        <h2 className="t2 mt-5 !text-[1.5rem]">{step === "agenda" ? "Votre rendez-vous" : "Vos coordonnées"}</h2>
      </div>

      <div className="in mt-6 p-4">
        <ul className="grid gap-1.5">{list.map((s) => <li key={s.id} className="flex justify-between gap-4"><span>{s.nom}</span><span className="shrink-0 text-muted">{s.duration ? heures(s.duration) : "environ 1 h"}</span></li>)}</ul>
        {list.length > 0 && <p className={`flex justify-between gap-4 font-medium ${list.length > 0 ? "mt-2.5 border-t border-line-strong/60 pt-2.5" : ""}`}><span>{step === "vous" ? <span className="first-letter:uppercase">{when}</span> : "Durée à prévoir"}</span><span className="shrink-0">{heures(duration)}{priced && `, ${chf(total)}`}</span></p>}
        {!list.length && <p className="text-muted">Choisissez au moins un soin.</p>}
        {step === "agenda" && <button type="button" onClick={() => setChoose(!choose)} aria-expanded={choose} className="link mt-3 text-[0.8125rem] text-muted">{choose ? "Fermer la liste" : "Modifier les soins"}</button>}
      </div>
      {alone && <p className="mt-3 rounded-[1rem] bg-sand/70 px-4 py-3 text-[0.8125rem]">Le microneedling se pratique seul. Gardez-le pour une séance à part et réservez vos autres soins à une autre date.</p>}

      {step === "agenda" && (
        <>
          {choose && <div className="mt-5 grid auto-rows-fr grid-cols-2 gap-3">{soins.map((s) => <button key={s.id} type="button" aria-pressed={picked.includes(s.id)} onClick={() => toggle(s.id)} className="pick min-h-12 px-2 py-2 text-[0.8125rem]">{s.nom}</button>)}</div>}
          {!data && !failed && <p className="py-14 text-center text-muted" role="status">Lecture de l’agenda</p>}
          {failed && <p className="py-10 text-center" role="alert">L’agenda ne répond pas. <button type="button" className="link" onClick={() => void load().catch(() => setFailed(true))}>Réessayer</button></p>}
          {data && (
            <div className="mt-6">
              <div className="mb-4 flex items-center justify-between">
                <button type="button" aria-label="Mois précédent" disabled={at <= 0} onClick={() => turn(-1)} className="pick size-11 !rounded-full"><Arrow back /></button>
                <h3 className="t3 first-letter:uppercase" aria-live="polite">{MOIS.format(new Date(`${month}-01T12:00Z`))}</h3>
                <button type="button" aria-label="Mois suivant" disabled={at >= months.length - 1} onClick={() => turn(1)} className="pick size-11 !rounded-full"><Arrow /></button>
              </div>
              <div className="grid grid-cols-7 text-center text-[0.75rem] text-muted" aria-hidden="true">{["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((d) => <span key={d} className="pb-2">{d}</span>)}</div>
              <div className="grid grid-cols-7 gap-y-1">
                {Array.from({ length: weekday(`${month}-01`) }, (_, i) => <span key={i} />)}
                {Array.from({ length: new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`).map((d, i) => (
                  <button key={d} type="button" aria-pressed={day === d} aria-label={longDay(d)} disabled={!byDay.get(d)?.length} onClick={() => { setDay(d); setTime(""); requestAnimationFrame(() => hoursRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })); }}
                    className="mx-auto grid aspect-square w-[88%] max-w-10 place-items-center rounded-full tabular-nums disabled:text-line-strong aria-pressed:text-cocoa aria-pressed:shadow-[var(--in-sm),inset_0_0_0_1.5px_var(--cocoa)] [&:not(:disabled):not([aria-pressed=true])]:shadow-[var(--up-sm)]">{i + 1}</button>
                ))}
              </div>
              {full && <p className="mt-5 text-center">Aucune plage de {heures(duration)} n’est libre d’un seul tenant. Retirez un soin pour voir plus de créneaux.</p>}
              {day && (
                <div ref={hoursRef} className="mt-6" aria-live="polite">
                  <h3 className="t3 text-center first-letter:uppercase">{longDay(day)}</h3>
                  <div className={`mt-4 grid gap-3 grid-cols-4`}>{slots.map((k) => <button key={k} type="button" aria-pressed={time === k} onClick={() => setTime(k)} className="pick h-11 !rounded-full px-1 text-[0.8125rem] tabular-nums">{k}</button>)}</div>
                </div>
              )}
              {error && <p role="alert" className="mt-4 text-center text-danger">{error}</p>}
              <button type="button" disabled={!list.length || !day || !time || alone} onClick={() => { setError(""); setStep("vous"); }} className="btn btn-primary mt-7 w-full">Continuer</button>
            </div>
          )}
        </>
      )}

      {step === "vous" && (
        <form onSubmit={submit} className="mt-6 grid grid-cols-2 gap-4">
          <label><span className="label">Prénom</span><input className="field" name="first_name" required autoComplete="given-name" maxLength={60} defaultValue={data?.me?.first_name} /></label>
          <label><span className="label">Nom</span><input className="field" name="last_name" required autoComplete="family-name" maxLength={60} defaultValue={data?.me?.last_name} /></label>
          <label className="col-span-2"><span className="label">E-mail</span><input className="field" type="email" name="email" required autoComplete="email" maxLength={120} defaultValue={data?.me?.email} /></label>
          <label className="col-span-2"><span className="label">Téléphone</span><input className="field" type="tel" name="phone" required autoComplete="tel" maxLength={21} defaultValue={data?.me?.phone} /></label>
          <fieldset className="col-span-2"><legend className="label">Recevoir mon rappel par</legend><div className="grid grid-cols-2 gap-3">{([["whatsapp", "WhatsApp"], ["email", "E-mail"]] as const).map(([k, l]) => <label key={k} className="pick h-12 cursor-pointer gap-2.5 !rounded-full"><input type="radio" name="rappel" value={k} checked={by === k} onChange={() => setBy(k)} className="size-4 accent-[var(--cocoa)]" />{l}</label>)}</div></fieldset>
          <label className="col-span-2"><span className="label">Un mot sur votre peau (facultatif)</span><textarea className="field min-h-20" name="message" maxLength={1200} /></label>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[999rem]" />
          {scan && <label className="col-span-2 flex items-start gap-3 text-[0.8125rem]"><input type="checkbox" checked={withScan} onChange={(e) => setWithScan(e.target.checked)} className="mt-0.5 size-4 accent-[var(--cocoa)]" /><span>Joindre mon Skin Scanner : {scan}. La photo n’est pas envoyée.</span></label>}
          {error && <p role="alert" className="col-span-2 text-danger">{error}</p>}
          <button className="btn btn-primary col-span-2 mt-1" disabled={pending}>{pending ? "Un instant" : data?.offline ? "Envoyer sur WhatsApp" : "Valider mon rendez-vous"}</button>
          <button type="button" onClick={() => setStep("agenda")} className="link col-span-2 mx-auto text-muted">Changer l’horaire</button>
          <p className="small col-span-2 text-center">En validant, vous acceptez les <Link href="/cgv" target="_blank" className="link">conditions générales</Link> et la <Link href="/confidentialite" target="_blank" className="link">politique de confidentialité</Link>.</p>
        </form>
      )}
    </div>
  );
}

export function BookingDialog({ ids, close }: { ids: string[]; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    d?.querySelector<HTMLElement>("[data-start]")?.focus({ preventScroll: true });
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; d?.close(); };
  }, []);
  return (
    <dialog ref={ref} onClose={(e) => e.target === ref.current && close()} onClick={(e) => e.target === ref.current && close()} aria-label="Prendre rendez-vous" className="fiche m-auto w-[min(32rem,calc(100vw-1.5rem))] overflow-hidden rounded-[2rem] bg-bg p-0 text-ink">
      <button type="button" onClick={close} aria-label="Fermer" className="ml-auto mr-2.5 mt-2 grid size-11 place-items-center rounded-full"><Close /></button>
      <div data-start tabIndex={-1} className="max-h-[calc(92dvh-3.5rem)] overflow-y-auto overscroll-contain outline-none"><Booking initial={ids} onClose={close} /></div>
    </dialog>
  );
}
