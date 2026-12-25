"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { notify, propose, setStatus, visitLink, withdraw, type State } from "@/app/admin/actions";
import { noms } from "@/content/soins";
import { dayOf, longDay, shortDay, timeOf, heures } from "@/lib/dates";
import type { Appointment, ApptStatus, Client } from "@/lib/db";
import { change } from "@/lib/change";
import { ANNULE, avecLien, fill, intl, PROPOSE } from "@/lib/message";
import type { Settings } from "@/lib/settings";
import { AppointmentForm, type SoinLite } from "./appointment-form";
import { Receipt } from "./receipt";
import { Modal } from "./ui";

export const STATUS: Record<ApptStatus, string> = { demande: "À confirmer", confirme: "Confirmé", honore: "Venue", annule: "Annulé", absent: "Absente" };
const MOMENT: Record<string, string> = { matin: "le matin", "apres-midi": "l’après-midi", "fin-journee": "en fin de journée" };
export const when = (a: Appointment) => { if (a.starts_at) return `${longDay(dayOf(a.starts_at))} à ${timeOf(a.starts_at)}`; const [d, m] = a.preference.split("|"); return d ? `Souhaite ${longDay(d)}, ${MOMENT[m] ?? m}` : "Horaire à fixer"; };

type P = { a: Appointment; client?: Client; clients: Client[]; soins: SoinLite[]; settings: Settings; canMail: boolean };
const at = (iso: string) => `${longDay(dayOf(iso))} à ${timeOf(iso)}`;
const nameOf = (c?: Client) => (c ? `${c.first_name} ${c.last_name}`.trim() : "Cliente supprimée");

/** Où en est un changement d'horaire. */
export function ChangeNote({ a }: { a: Appointment }) {
  const c = change(a);
  if (!c) return null;
  const text = { propose: `Horaire proposé : ${c.at && at(c.at)}. En attente de sa réponse.`, accepte: "La cliente a accepté ce nouvel horaire.", refuse: `La cliente garde cet horaire. Vous aviez proposé ${c.at && at(c.at)}.`, deplace: `Déplacé par la cliente. Avant : ${c.at && at(c.at)}.`, annule: "Annulé par la cliente." }[c.kind];
  return <p className="mt-1.5 text-[0.8125rem] font-medium text-cocoa">{text}</p>;
}

export function AppointmentRow({ hideName, ...p }: P & { hideName?: boolean }) {
  const { a, client: c } = p;
  const [busy, go] = useTransition();
  const past = Boolean(a.starts_at && Date.parse(a.starts_at) < Date.now());
  const set = (s: ApptStatus) => go(() => setStatus(a.id, s));
  return (
    <li className={`border-b border-line py-5 last:border-0 ${busy ? "opacity-50" : ""}`}>
      <Modal title="Rendez-vous" className="block w-full text-left" label={
        <span className="flex items-start justify-between gap-4">
          <span className="min-w-0"><span className="block font-medium first-letter:uppercase">{when(a)}</span>{!hideName && <span className="block underline decoration-line-strong underline-offset-4">{nameOf(c)}</span>}<span className="block text-[0.8125rem] text-ink-soft">{noms(a.soins)}</span></span>
          <span className={`shrink-0 text-[0.875rem] ${a.status === "demande" ? "font-medium text-cocoa" : "text-muted"}`}>{STATUS[a.status]}</span>
        </span>}>{(close) => <Sheet {...p} close={close} />}</Modal>
      <ChangeNote a={a} />
      {(a.message || a.note) && <p className="mt-2 whitespace-pre-line rounded-[0.8rem] bg-bg-soft px-4 py-2.5 text-[0.8125rem] text-ink-soft">{[a.message, a.note].filter(Boolean).join("\n")}</p>}
      <div className="mt-3.5 flex flex-wrap gap-3">
        {a.status === "demande" && <Modal label={a.starts_at ? "Confirmer" : "Fixer l’horaire"} title="Confirmer le rendez-vous" className="btn btn-primary btn-xs">{(close) => <AppointmentForm a={{ ...a, status: "confirme" }} clients={p.clients} soins={p.soins} onDone={close} submit="Confirmer" />}</Modal>}
        {a.status === "confirme" && past && <><button type="button" className="btn btn-xs" onClick={() => set("honore")}>Elle est venue</button><button type="button" className="btn btn-xs" onClick={() => set("absent")}>Absente</button></>}
        {a.status === "confirme" && !past && a.starts_at && c && <Modal label="Rappel" title="Envoyer un rappel" className="btn btn-xs">{(close) => <Notify a={a} c={c} s={p.settings} canMail={p.canMail} close={close} kind="rappel" />}</Modal>}
        {a.status === "honore" && <Link href={`/admin/comptabilite?facturer=${a.id}`} className="btn btn-xs">Facturer</Link>}
        {c && (a.status === "honore" || (a.status === "confirme" && past)) && <Modal label="Reçu" title="Reçu de paiement" className="btn btn-xs">{() => <Receipt id={a.id} c={c} canMail={p.canMail} />}</Modal>}
        <Modal label="Ouvrir" title="Rendez-vous" className="btn btn-xs">{(close) => <Sheet {...p} close={close} />}</Modal>
      </div>
    </li>
  );
}

type Kind = "confirme" | "rappel" | "propose" | "annule";
/** Un rendez-vous ouvert : tout ce que la gérante peut en faire. */
export function Sheet({ a: row, client: c, clients, soins, settings, canMail, close }: P & { close: () => void }) {
  const [view, setView] = useState<"" | "edit" | "propose" | "cancel" | "recu" | Kind>("");
  const [sent, setSent] = useState("");
  const [busy, go] = useTransition();
  const router = useRouter(), dirty = useRef(false);
  // La liste derrière ne bouge qu'une fois la fenêtre refermée, pour laisser le temps d'envoyer le message.
  useEffect(() => () => { if (dirty.current) router.refresh(); }, [router]);
  const a = sent ? { ...row, preference: `propose|${sent}` } : row;
  const past = Boolean(a.starts_at && Date.parse(a.starts_at) < Date.now()), active = a.status === "confirme" || a.status === "demande", k = change(a)?.kind;
  if (view === "edit") return <><Back onClick={() => setView("")} /><AppointmentForm a={a} clients={clients} soins={soins} onDone={close} /></>;
  if ((view === "confirme" || view === "rappel" || view === "annule" || (view === "propose" && sent)) && c) return <>{view === "annule" ? <p className="mb-5">Le rendez-vous est annulé. Prévenez {c.first_name} :</p> : <Back onClick={() => setView("")} />}{view === "propose" && <p className="mb-5">La proposition est prête. Envoyez-la à {c.first_name} : son lien lui permet d’accepter ou de choisir un autre horaire.</p>}<Notify a={a} c={c} s={settings} canMail={canMail} close={close} kind={view} /></>;
  if (view === "recu" && c) return <><Back onClick={() => setView("")} /><Receipt id={a.id} c={c} canMail={canMail} changed={() => { dirty.current = true; }} /></>;
  if (view === "propose") return <><Back onClick={() => setView("")} /><Propose a={a} done={(x) => { dirty.current = true; setSent(x); }} /></>;
  return (
    <div>
      <p className="t3 first-letter:uppercase">{when(a)}</p>
      <p className="mt-1 text-ink-soft">{noms(a.soins)}, {heures(a.duration)}</p>
      <p className={`mt-1 text-[0.875rem] ${a.status === "demande" ? "font-medium text-cocoa" : "text-muted"}`}>{STATUS[a.status]}</p>
      <ChangeNote a={a} />
      <div className="mt-5 border-t border-line pt-5">
        {c ? <Link href={`/admin/clientes/${c.id}`} className="link font-medium">{nameOf(c)}</Link> : nameOf(c)}
        {c && <p className="mt-1 break-words text-[0.875rem] text-ink-soft">{c.phone && <a href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a>}{c.phone && c.email && <br />}{c.email}</p>}
        <p className="small mt-1">{[`Rappel par ${a.remind_by === "whatsapp" ? "WhatsApp" : "e-mail"}`, c && !c.email && a.remind_by === "email" && "pas d’e-mail dans sa fiche", a.confirmed_at && `confirmation envoyée le ${shortDay(dayOf(a.confirmed_at))}`, a.reminded_at && `rappel envoyé le ${shortDay(dayOf(a.reminded_at))}`].filter(Boolean).join(", ")}</p>
      </div>
      {(a.message || a.note) && <p className="mt-4 whitespace-pre-line rounded-[0.8rem] bg-bg-soft px-4 py-2.5 text-[0.8125rem] text-ink-soft">{[a.message, a.note].filter(Boolean).join("\n")}</p>}
      {view === "cancel" ? (
        <div className="in mt-6 p-4"><p>Annuler ce rendez-vous ?</p><div className="mt-4 grid grid-cols-2 gap-3"><button type="button" disabled={busy} className="btn !px-2 !text-danger" onClick={() => go(async () => { await setStatus(a.id, "annule", true); dirty.current = true; if (c && !past) setView("annule"); else close(); })}>Oui, annuler</button><button type="button" className="btn !px-2" onClick={() => setView("")}>Le garder</button></div></div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {active && !past && a.starts_at && c && (k === "propose"
            ? <><button type="button" className="btn btn-primary" onClick={() => { setSent(change(a)!.at); setView("propose"); }}>Renvoyer la proposition</button><button type="button" className="btn" disabled={busy} onClick={() => go(async () => { await withdraw(a.id); setSent(""); })}>Retirer la proposition</button></>
            : <button type="button" className="btn btn-primary" onClick={() => setView("propose")}>Proposer un autre horaire</button>)}
          <button type="button" className="btn" onClick={() => setView("edit")}>Modifier</button>
          {a.status === "confirme" && !past && c && <button type="button" className="btn" onClick={() => setView(a.confirmed_at ? "rappel" : "confirme")}>Prévenir</button>}
          {(a.status === "confirme" || a.status === "honore") && c && <button type="button" className="btn" onClick={() => setView("recu")}>Reçu de paiement</button>}
          {active && <button type="button" className="btn !text-danger" onClick={() => setView("cancel")}>Annuler</button>}
        </div>
      )}
    </div>
  );
}
const Back = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick} className="link mb-5 text-[0.875rem] text-muted">Retour</button>;

function Propose({ a, done }: { a: Appointment; done: (at: string) => void }) {
  const [day, setDay] = useState(dayOf(a.starts_at!)), [time, setTime] = useState(timeOf(a.starts_at!));
  const [error, setError] = useState("");
  const [busy, go] = useTransition();
  return (
    <form className="grid grid-cols-2 gap-5" onSubmit={(e) => { e.preventDefault(); go(async () => { const r = await propose(a.id, day, time); if (r.at) done(r.at); else setError(r.error ?? ""); }); }}>
      <p className="col-span-full text-ink-soft">Le rendez-vous garde son horaire actuel jusqu’à la réponse de la cliente.</p>
      <label><span className="label">Jour</span><input className="field" type="date" required value={day} onChange={(e) => setDay(e.target.value)} /></label>
      <label><span className="label">Heure</span><input className="field" type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></label>
      {error && <p role="alert" className="col-span-full text-danger">{error}</p>}
      <button className="btn btn-primary col-span-full" disabled={busy}>{busy ? "Un instant" : "Préparer la proposition"}</button>
    </form>
  );
}

/** Message écrit d'avance, relu puis envoyé sur WhatsApp ou par e-mail, le choix de la cliente en premier. */
function Notify({ a, c, s, canMail, close, kind: first_kind }: { a: Appointment; c: Client; s: Settings; canMail: boolean; close: () => void; kind: Kind }) {
  const [kind, setKind] = useState<Kind>(first_kind);
  const [link, setLink] = useState("");
  const model = (k: Kind, url: string) => {
    const to = change(a)?.at ?? "";
    const [sub, txt] = k === "propose" ? ["Un autre horaire pour votre rendez-vous", PROPOSE] : k === "annule" ? ["Votre rendez-vous est annulé", ANNULE] : k === "rappel" ? [s.reminder_subject, avecLien(s.reminder, "{lien}")] : [s.confirm_subject, avecLien(s.confirm, "{lien}")];
    return [sub, txt].map((x) => fill(x, a, c, s).replaceAll("{lien}", url).replaceAll("{nouveau}", to && at(to)));
  };
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [state, setState] = useState<State>(null);
  const [busy, go] = useTransition();
  const pick = (k: Kind, url = link) => { const [x, y] = model(k, url); setKind(k); setSubject(x); setText(y); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { let off = false; void visitLink(a.id).then((url) => { if (!off) { setLink(url); pick(first_kind, url); } }).catch(() => !off && setState({ error: "Le lien n’a pas pu être préparé. Fermez puis rouvrez." })); return () => { off = true; }; }, []);
  const tel = intl(c.phone), first = tel && (a.remind_by === "whatsapp" || !c.email) ? "whatsapp" : "email", cls = (k: string) => `btn btn-sm ${k === first ? "btn-primary -order-1" : ""}`;
  const send = (mail: boolean) => go(async () => { const r = await notify(a.id, kind, mail ? { subject, text } : null); setState(r); if (r?.ok) setTimeout(close, 900); });
  if (!link) return <p className={state?.error ? "text-danger" : "text-muted"} role="status">{state?.error ?? "Un instant"}</p>;
  return (
    <div className="grid gap-5">
      {(kind === "confirme" || kind === "rappel") && <div className="grid grid-cols-2 gap-4">{([["confirme", "Confirmation"], ["rappel", "Rappel"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => pick(k)} className="pick h-12">{l}</button>)}</div>}
      <p className="small">{c.first_name} a choisi {a.remind_by === "whatsapp" ? "WhatsApp" : "l’e-mail"}. {[c.phone, c.email].filter(Boolean).join(", ") || "Ajoutez son numéro ou son e-mail dans sa fiche."}</p>
      <label><span className="label">Message</span><textarea className="field min-h-64" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <label><span className="label">Objet de l’e-mail</span><input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
      <div className="flex flex-wrap gap-3">
        {tel && <a className={cls("whatsapp")} href={`https://wa.me/${tel}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" onClick={() => send(false)}>Envoyer sur WhatsApp</a>}
        {c.email && <button type="button" className={cls("email")} disabled={busy || !canMail || Boolean(state?.ok)} onClick={() => send(true)}>{busy ? "Envoi en cours" : "Envoyer l’e-mail"}</button>}
      </div>
      {c.email && !canMail && <p className="small">L’envoi par e-mail sera actif dès que Resend sera branché.</p>}
      {state?.ok && <p role="status" className="text-success">{state.ok}</p>}{state?.error && <p role="alert" className="text-danger">{state.error}</p>}
    </div>
  );
}
