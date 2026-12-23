"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { book } from "@/app/(site)/rendez-vous/actions";
import { chf, longDay, weekday } from "@/lib/dates";
import type { Hours } from "@/lib/settings";
import { useSoins } from "./soins-provider";
import { openDays } from "@/lib/slots";

type S = { id: string; nom: string; price: number | null; promo: number | null; duration: number | null };
const MOMENTS = [["matin", "Matin"], ["apres-midi", "Après-midi"], ["fin-journee", "Fin de journée"]] as const;
const NONE: Hours = Array(7).fill(null);

export function BookingForm({ soins, initial, hours, step, busy, phone, offline, me }: { soins: S[]; initial: string[]; hours: Hours | null; step: number; busy: { starts_at: string | null; duration: number }[]; phone: string; offline: boolean; me: { first_name: string; last_name: string; email: string; phone: string; remind_by: "whatsapp" | "email" } | null }) {
  const [picked, setPicked] = useState(initial);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [scan, setScan] = useState("");
  const [withScan, setWithScan] = useState(false);
  const [by, setBy] = useState<"whatsapp" | "email">(me?.remind_by ?? "whatsapp");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const { clear } = useSoins();
  const [pending, start] = useTransition();
  useEffect(() => { try { setScan(sessionStorage.getItem("sg-scan") ?? ""); } catch {} }, []);

  const duration = Math.max(30, picked.reduce((n, id) => n + (soins.find((s) => s.id === id)?.duration ?? 60), 0));
  const days = useMemo(() => openDays(hours ?? NONE, step, duration, busy), [hours, step, duration, busy]);
  const chosen = days.find((d) => d.day === day);
  const times = hours ? (chosen?.slots ?? []).map((t) => [t, t] as const) : MOMENTS;
  const total = picked.map((id) => soins.find((s) => s.id === id)).filter((s) => s?.price != null).reduce((n, s) => n + (s!.promo ?? s!.price!), 0);
  const allPriced = picked.length > 0 && picked.every((id) => soins.find((s) => s.id === id)?.price != null);
  const names = picked.map((id) => soins.find((s) => s.id === id)?.nom).join(", ");
  const moment = MOMENTS.find(([k]) => k === time)?.[1].toLowerCase() ?? time;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    if (!picked.length) return setError("Choisissez au moins un soin.");
    if (!day || !time) return setError("Choisissez un jour et un moment.");
    if (hours && !chosen?.slots.includes(time)) return setError("Ce créneau ne suffit plus pour les soins choisis. Prenez-en un autre.");
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (offline) {
      const text = `Bonjour, je souhaite prendre rendez-vous.\n\nSoins : ${names}\nQuand : ${longDay(day)}, ${moment}\nNom : ${f.first_name} ${f.last_name}\nE-mail : ${f.email}\nTéléphone : ${f.phone}\nRappels : ${by === "email" ? "e-mail" : "WhatsApp"}${f.message ? `\n\n${f.message}` : ""}${withScan ? `\n\nMon scan : ${scan}` : ""}`;
      location.href = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
      return;
    }
    start(async () => {
      const r = await book({ soins: picked as never, day, time, first_name: f.first_name, last_name: f.last_name, email: f.email, phone: f.phone, remind_by: by, message: f.message ?? "", scan: withScan ? scan : "", website: f.website ?? "" });
      if (r.ok) { setDone(true); clear(); try { if (r.ref) sessionStorage.setItem("sg-ref", r.ref); } catch {} scrollTo({ top: 0, behavior: "smooth" }); } else setError(r.error);
    });
  };

  if (done)
    return (
      <div className="up mt-10 max-w-2xl p-8 lg:p-12" role="status">
        <h2 className="t2">Votre demande est envoyée.</h2>
        <p className="lead mt-4">{names}, {longDay(day)}, {moment}. Skin Glow vous confirme l’horaire par {by === "email" ? "e-mail" : "WhatsApp"}.</p>
        <Link href="/mon-espace" className="btn mt-8">{me ? "Voir mes rendez-vous" : "Créer mon espace"}</Link>
      </div>
    );

  const lead = days.length ? weekday(days[0].day) : 0;
  return (
    <form onSubmit={submit} className="mt-9 grid gap-10 lg:grid-cols-[1.45fr_1fr] lg:items-start lg:gap-16">
      <div className="grid min-w-0 gap-10">
        <fieldset>
          <legend className="t3 mb-4">Vos soins</legend>
          <div className="grid auto-rows-fr grid-cols-2 gap-4 sm:grid-cols-3">
            {soins.map((s) => (
              <button key={s.id} type="button" aria-pressed={picked.includes(s.id)} onClick={() => { setPicked(picked.includes(s.id) ? picked.filter((x) => x !== s.id) : [...picked, s.id].slice(-5)); }} className="pick min-h-[3.75rem] px-3 py-3 ">{s.nom}</button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="t3 mb-4">Le jour</legend>
          <div className="up p-4 sm:p-6">
            <div className="grid grid-cols-7 text-center text-sm text-muted" aria-hidden="true">{["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((d) => <span key={d} className="pb-3">{d}</span>)}</div>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
              {Array.from({ length: lead }, (_, i) => <span key={i} />)}
              {days.map((d, i) => {
                const n = Number(d.day.slice(8));
                return (
                  <button key={d.day} type="button" aria-pressed={day === d.day} aria-label={longDay(d.day)} disabled={hours ? !d.slots.length : false} onClick={() => { setDay(d.day); setTime(""); }}
                    className="relative grid aspect-square place-items-center rounded-full tabular-nums transition-shadow disabled:text-line-strong aria-pressed:bg-ink aria-pressed:text-white [&:not(:disabled):not([aria-pressed=true]):hover]:shadow-[var(--in-sm)]">
                    {n}
                    {(n === 1 || i === 0) && <span className="absolute -bottom-0.5 text-[0.625rem] leading-none opacity-70">{new Intl.DateTimeFormat("fr-CH", { month: "short", timeZone: "UTC" }).format(new Date(`${d.day}T12:00Z`))}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </fieldset>

        {day && (
          <fieldset>
            <legend className="t3 mb-4 first-letter:uppercase">{longDay(day)}</legend>
            <div className={`grid gap-4 ${hours ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-3"}`}>
              {times.map(([k, l]) => <button key={k} type="button" aria-pressed={time === k} onClick={() => setTime(k)} className="pick h-14 px-1 text-[0.8125rem] tabular-nums">{l}</button>)}
            </div>
          </fieldset>
        )}
      </div>

      <div className="up min-w-0 p-6 sm:p-8 lg:sticky lg:top-28">
        <h2 className="t3">Vos coordonnées</h2>
        <p className="small mt-2">{names || "Aucun soin choisi pour l’instant."}{day && time ? `, ${longDay(day)}, ${moment}` : ""}</p>
        {allPriced && <p className="mt-1 font-medium">{chf(total)}</p>}
        <div className="mt-6 grid gap-4">
          <div className="grid grid-cols-2 gap-4">
            <label><span className="label">Prénom</span><input className="field" name="first_name" required defaultValue={me?.first_name} autoComplete="given-name" maxLength={60} /></label>
            <label><span className="label">Nom</span><input className="field" name="last_name" required defaultValue={me?.last_name} autoComplete="family-name" maxLength={60} /></label>
          </div>
          <label><span className="label">E-mail</span><input className="field" type="email" name="email" required defaultValue={me?.email} autoComplete="email" maxLength={120} /></label>
          <label><span className="label">Téléphone</span><input className="field" type="tel" name="phone" required defaultValue={me?.phone} autoComplete="tel" maxLength={21} /></label>
          <fieldset><legend className="label">Recevoir mes rappels par</legend><div className="grid grid-cols-2 gap-4">{([["whatsapp", "WhatsApp"], ["email", "E-mail"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={by === k} onClick={() => setBy(k)} className="pick h-13">{l}</button>)}</div></fieldset>
          <label><span className="label">Un mot sur votre peau (facultatif)</span><textarea className="field min-h-24" name="message" maxLength={1200} /></label>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[999rem]" />
          {scan && (
            <label className="flex items-start gap-3 text-[0.8125rem]"><input type="checkbox" checked={withScan} onChange={(e) => setWithScan(e.target.checked)} className="mt-1 size-4 accent-[var(--cocoa)]" /><span>Joindre les observations de mon Skin Scanner : {scan}. La photo n’est pas envoyée.</span></label>
          )}
        </div>
        {error && <p role="alert" className="mt-5 text-danger">{error}</p>}
        <button className="btn btn-primary mt-6 w-full" disabled={pending}>{pending ? "Envoi en cours" : offline ? "Envoyer sur WhatsApp" : "Envoyer ma demande"}</button>
        <p className="small mt-4">En envoyant, vous acceptez les <Link href="/cgv" className="link">conditions générales</Link> et la <Link href="/confidentialite" className="link">politique de confidentialité</Link>.</p>
      </div>
    </form>
  );
}
