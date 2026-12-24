"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { book } from "@/app/(site)/rendez-vous/actions";
import { longDay } from "@/lib/dates";
import { Close } from "./icons";
import { cachedAgenda, readAgenda, SlotPicker, type Agenda } from "./slot-picker";
import { bascule, reservables, seSuffit } from "@/content/soins";
import { MAX_CART, useSoins } from "./soins-provider";
import { Ligne, Total } from "./total";



/** Le rendez-vous en trois écrans : l'agenda, les coordonnées, le merci. */
export function Booking({ initial, onClose }: { initial: string[]; onClose?: () => void }) {
  const { soins, booked } = useSoins();
  const [data, setData] = useState<Agenda | null>(cachedAgenda);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState(reservables(initial.map((id) => soins.find((s) => s.id === id)).filter((s) => s != null)).map((s) => s.id).slice(0, MAX_CART));
  const [choose, setChoose] = useState(!initial.length);
  const [step, setStep] = useState<"agenda" | "vous" | "merci">("agenda");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [by, setBy] = useState<"whatsapp" | "email">("whatsapp");
  const [scan, setScan] = useState("");
  const [withScan, setWithScan] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const [pending, go] = useTransition();
  const top = useRef<HTMLDivElement>(null);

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
  const alone = seSuffit(picked);
  const when = `${longDay(day || "2026-01-01")} à ${time}`;
  const toggle = (id: string) => { setPicked(bascule(picked, id, soins).slice(-MAX_CART)); setTime(""); };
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
      if (r.ok) { setName(f.first_name.trim()); setToken(r.token); try { if (r.ref) sessionStorage.setItem("sg-ref", r.ref); } catch {} booked(picked); setStep("merci"); }
      else { setError(r.error); if (/créneau/.test(r.error)) { void load().catch(() => {}); setTime(""); setStep("agenda"); } }
    });
  };

  if (step === "merci")
    return (
      <div ref={top} className="px-6 pb-10 pt-2 text-center sm:px-10" role="status">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="Skin Glow Geneva" width={1246} height={836} className="mx-auto h-auto w-44" />
        <h2 className="t2 mt-8">Merci {name}, votre rendez-vous est {sure ? "pris" : "demandé"}.</h2>
        <p className="mt-6 text-ink-soft">On se voit</p>
        <p className="t2 mt-1 !text-[1.45rem]">{when}</p>
        <p className="mt-3 text-ink-soft">{names}</p>
        <Total list={list} className="mx-auto mt-5 max-w-[19rem] border-t border-line pt-4 text-left" />
        <p className="small mt-3">Le règlement se fait au cabinet.</p>
        <address className="in mx-auto mt-6 w-fit px-6 py-4 not-italic">Skin Glow Geneva<br />{data?.address}</address>
        <p className="small mx-auto mt-4 max-w-[22rem]">{sure ? "" : "Skin Glow vous confirme ce créneau rapidement. "}Votre rappel arrivera par {by === "email" ? "e-mail" : data?.wa ? "WhatsApp" : "e-mail ou WhatsApp"}.{data?.street ? "" : " L’adresse complète vous sera envoyée."}</p>
        <p className="t3 mt-6">À très vite !</p>
        <div className="mt-7 grid gap-3">
          <Link href="/mon-espace" onClick={onClose} className="btn">{data?.me ? "Voir mes rendez-vous" : "Créer mon espace"}</Link>
          {token && !data?.me && <Link href={`/rdv/${token}`} onClick={onClose} className="link mx-auto">Modifier ou annuler</Link>}
          {onClose && <button type="button" onClick={onClose} className="link mx-auto text-muted">Fermer</button>}
        </div>
      </div>
    );

  return (
    <div ref={top} className="px-5 pb-8 pt-2 sm:px-9">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="Skin Glow Geneva" width={1246} height={836} className="mx-auto h-auto w-32" />
        <h2 className="t2 mt-5 !text-[1.5rem]">{step === "agenda" ? "Votre rendez-vous" : "Vos coordonnées"}</h2>
      </div>

      <div className="in mt-6 p-4">
        <ul className="grid gap-1.5">{list.map((s, i) => <li key={s.id} className="flex justify-between gap-4"><span>{s.nom}</span><Ligne list={list} i={i} className="shrink-0 text-right" /></li>)}</ul>
        <Total list={list} className="mt-3 border-t border-line-strong/60 pt-3" />
        {step === "vous" && <p className="mt-3 border-t border-line-strong/60 pt-3 font-medium first-letter:uppercase">{when}</p>}
        {!list.length && <p className="text-muted">Choisissez au moins un soin.</p>}
        {step === "agenda" && <button type="button" onClick={() => setChoose(!choose)} aria-expanded={choose} className="link mt-3 text-[0.8125rem] text-muted">{choose ? "Fermer la liste" : "Modifier les soins"}</button>}
      </div>
      {alone && <p className="mt-3 rounded-[1rem] bg-sand/70 px-4 py-3 text-[0.8125rem]">Le microneedling se pratique seul. Gardez-le pour une séance à part et réservez vos autres soins à une autre date.</p>}

      {step === "agenda" && (
        <>
          {choose && <div className="mt-5 grid auto-rows-fr grid-cols-2 gap-3">{reservables(soins).map((s) => <button key={s.id} type="button" aria-pressed={picked.includes(s.id)} onClick={() => toggle(s.id)} className="pick min-h-12 px-2 py-2 text-[0.8125rem]">{s.nom}</button>)}</div>}
          {!data && !failed && <p className="py-14 text-center text-muted" role="status">Lecture de l’agenda</p>}
          {failed && <p className="py-10 text-center" role="alert">L’agenda ne répond pas. <button type="button" className="link" onClick={() => void load().catch(() => setFailed(true))}>Réessayer</button></p>}
          {data && (
            <div className="mt-6">
              <SlotPicker data={data} duration={duration} day={day} time={time} onDay={(x) => { setDay(x); setTime(""); }} onTime={setTime} />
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
          <p className="small col-span-2 text-center">Rien à payer maintenant, le règlement se fait au cabinet.</p>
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
      <button type="button" onClick={close} aria-label="Fermer" className="croix ml-auto mr-2.5 mt-2"><Close /></button>
      <div data-start tabIndex={-1} className="max-h-[calc(92dvh-3.5rem)] overflow-y-auto overscroll-contain outline-none"><Booking initial={ids} onClose={close} /></div>
    </dialog>
  );
}
