"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { notify, setStatus, type State } from "@/app/admin/actions";
import { noms } from "@/content/soins";
import { dayOf, longDay, shortDay, timeOf } from "@/lib/dates";
import type { Appointment, ApptStatus, Client } from "@/lib/db";
import { fill, intl } from "@/lib/message";
import type { Settings } from "@/lib/settings";
import { AppointmentForm, type SoinLite } from "./appointment-form";
import { Modal } from "./ui";

export const STATUS: Record<ApptStatus, string> = { demande: "À confirmer", confirme: "Confirmé", honore: "Venue", annule: "Annulé", absent: "Absente" };
const MOMENT: Record<string, string> = { matin: "le matin", "apres-midi": "l’après-midi", "fin-journee": "en fin de journée" };
export const when = (a: Appointment) => { if (a.starts_at) return `${longDay(dayOf(a.starts_at))} à ${timeOf(a.starts_at)}`; const [d, m] = a.preference.split("|"); return d ? `Souhaite ${longDay(d)}, ${MOMENT[m] ?? m}` : "Horaire à fixer"; };

type P = { a: Appointment; client?: Client; clients: Client[]; soins: SoinLite[]; settings: Settings; canMail: boolean; hideName?: boolean };

export function AppointmentRow({ a, client: c, clients, soins, settings, canMail, hideName }: P) {
  const [busy, go] = useTransition();
  const name = c ? `${c.first_name} ${c.last_name}`.trim() : "Cliente supprimée";
  const past = Boolean(a.starts_at && Date.parse(a.starts_at) < Date.now());
  const set = (s: ApptStatus) => go(() => setStatus(a.id, s));
  return (
    <li className={`border-b border-line py-5 last:border-0 ${busy ? "opacity-50" : ""}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-medium first-letter:uppercase">{when(a)}</p>
          {!hideName && (c ? <Link href={`/admin/clientes/${c.id}`} className="link">{name}</Link> : name)}
          <p className="text-[0.8125rem] text-ink-soft">{noms(a.soins)}</p>
          {c && !hideName && <p className="small break-words"><a href={`tel:${c.phone.replace(/\s/g, "")}`} className="hover:text-ink">{c.phone}</a>{c.phone && c.email && ", "}<a href={`mailto:${c.email}`} className="hover:text-ink">{c.email}</a></p>}
        </div>
        <span className={`shrink-0 text-[0.875rem] ${a.status === "demande" ? "font-medium text-cocoa" : "text-muted"}`}>{STATUS[a.status]}</span>
      </div>
      {(a.message || a.note) && <p className="mt-2 whitespace-pre-line rounded-[0.8rem] bg-bg-soft px-4 py-2.5 text-[0.8125rem] text-ink-soft">{[a.message, a.note].filter(Boolean).join("\n")}</p>}
      {(a.confirmed_at || a.reminded_at) && <p className="small mt-2">{[a.confirmed_at && `Confirmation envoyée le ${shortDay(dayOf(a.confirmed_at))}`, a.reminded_at && `Rappel fait le ${shortDay(dayOf(a.reminded_at))}`].filter(Boolean).join(", ")}</p>}
      <div className="mt-3.5 flex flex-wrap gap-3">
        {a.status === "demande" && <Modal label={a.starts_at ? "Confirmer" : "Fixer l’horaire"} title="Confirmer le rendez-vous" className="btn btn-primary btn-xs">{(close) => <AppointmentForm a={{ ...a, status: "confirme" }} clients={clients} soins={soins} onDone={close} submit="Confirmer" />}</Modal>}
        {a.status === "confirme" && !past && c && <Modal label="Prévenir" title={`Message à ${name}`} className="btn btn-primary btn-xs">{(close) => <Notify a={a} c={c} s={settings} canMail={canMail} close={close} />}</Modal>}
        {a.status === "confirme" && past && <><button type="button" className="btn btn-xs" onClick={() => set("honore")}>Elle est venue</button><button type="button" className="btn btn-xs" onClick={() => set("absent")}>Absente</button></>}
        {a.status === "honore" && <Link href={`/admin/comptabilite?facturer=${a.id}`} className="btn btn-xs">Facturer</Link>}
        {a.status !== "demande" && <Modal label="Modifier" title="Modifier le rendez-vous" className="btn btn-xs">{(close) => <AppointmentForm a={a} clients={clients} soins={soins} onDone={close} />}</Modal>}
        {(a.status === "demande" || (a.status === "confirme" && !past)) && <button type="button" className="btn btn-xs" onClick={() => set("annule")}>Annuler</button>}
      </div>
    </li>
  );
}

/** Confirmation ou rappel, écrit d'avance, relu puis envoyé par le canal choisi par la cliente. */
function Notify({ a, c, s, canMail, close }: { a: Appointment; c: Client; s: Settings; canMail: boolean; close: () => void }) {
  const [kind, setKind] = useState<"confirme" | "rappel">(a.confirmed_at ? "rappel" : "confirme");
  const model = (k: typeof kind) => (k === "rappel" ? [s.reminder_subject, s.reminder] : [s.confirm_subject, s.confirm]).map((x) => fill(x, a, c, s));
  const [subject, setSubject] = useState(model(kind)[0]);
  const [text, setText] = useState(model(kind)[1]);
  const [state, setState] = useState<State>(null);
  const [busy, go] = useTransition();
  const pick = (k: typeof kind) => { setKind(k); setSubject(model(k)[0]); setText(model(k)[1]); };
  const send = (mail: boolean) => go(async () => { const r = await notify(a.id, kind, mail ? { subject, text } : null); setState(r); if (r?.ok) setTimeout(close, 900); });
  const phone = intl(c.phone), first = a.remind_by === "email" && c.email ? "email" : "whatsapp";
  const cls = (k: string) => `btn btn-sm ${k === first ? "btn-primary -order-1" : ""}`;
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-4">{([["confirme", "Confirmation"], ["rappel", "Rappel"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => pick(k)} className="pick h-12">{l}</button>)}</div>
      <p className="small">{c.first_name} préfère {a.remind_by === "email" ? "l’e-mail" : "WhatsApp"}. {c.phone}{c.phone && c.email && ", "}{c.email}</p>
      <label><span className="label">Message</span><textarea className="field min-h-64" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <label><span className="label">Objet de l’e-mail</span><input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
      <div className="flex flex-wrap gap-3">
        {phone && <a className={cls("whatsapp")} href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" onClick={() => send(false)}>Envoyer sur WhatsApp</a>}
        {c.email && (canMail
          ? <button type="button" className={cls("email")} disabled={busy} onClick={() => send(true)}>{busy ? "Envoi en cours" : "Envoyer l’e-mail"}</button>
          : <a className={cls("email")} href={`mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`} onClick={() => send(false)}>Envoyer par e-mail</a>)}
      </div>
      {state?.ok && <p role="status" className="text-success">{state.ok}</p>}{state?.error && <p role="alert" className="text-danger">{state.error}</p>}
    </div>
  );
}
