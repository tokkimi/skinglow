"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { answerVisit, cancelVisit, moveVisit } from "@/app/(site)/rdv/actions";
import { noms } from "@/content/soins";
import { change, type VisitData } from "@/lib/change";
import { dayOf, longDay, timeOf } from "@/lib/dates";
import type { ApptStatus } from "@/lib/db";
import { readAgenda, SlotPicker, type Agenda } from "./slot-picker";

export const ETAT: Record<ApptStatus, string> = { demande: "En attente de confirmation", confirme: "Confirmé", honore: "Terminé", annule: "Annulé", absent: "Manqué" };
const at = (iso: string) => `${longDay(dayOf(iso))} à ${timeOf(iso)}`;

/** Un rendez-vous vu par la cliente : elle répond au cabinet, déplace ou annule. */
export function Visit({ v, whatsapp }: { v: VisitData; whatsapp: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"" | "move" | "cancel">("");
  const [data, setData] = useState<Agenda | null>(null);
  const [day, setDay] = useState(""), [time, setTime] = useState("");
  const [error, setError] = useState(""), [ok, setOk] = useState("");
  const [busy, go] = useTransition();
  const c = change(v), open = Boolean(v.starts_at) && Date.parse(v.starts_at!) > Date.now() && (v.status === "confirme" || v.status === "demande");
  const load = () => void readAgenda().then((d) => setData({ ...d, busy: d.busy.filter((b) => !(b.starts_at && Date.parse(b.starts_at) === Date.parse(v.starts_at!) && b.duration === v.duration)) })).catch(() => { setMode(""); setError("L’agenda ne répond pas. Réessayez dans un instant."); });
  const run = (f: () => Promise<{ ok: true } | { ok: false; error: string }>, said: string) => go(async () => {
    setError(""); setOk("");
    const r = await f().catch(() => ({ ok: false as const, error: "Vérifiez votre connexion et réessayez." }));
    if (r.ok) { setOk(said); setMode(""); setData(null); setDay(""); setTime(""); router.refresh(); }
    else { setError(r.error); setTime(""); if (mode === "move") load(); }
  });
  const [d, m] = v.preference.split("|");
  return (
    <div className="py-5">
      <p className="t3 first-letter:uppercase">{v.starts_at ? at(v.starts_at) : `${longDay(d)}${{ matin: " le matin", "apres-midi": " l’après-midi", "fin-journee": " en fin de journée" }[m] ?? ""}`}</p>
      <p className="mt-0.5 text-ink-soft">{noms(v.soins)}</p>
      <p className={`small mt-0.5 ${v.status === "confirme" ? "!text-success" : ""}`}>{ETAT[v.status]}</p>
      {ok && <p role="status" className="mt-3 text-success">{ok}</p>}

      {open && c?.kind === "propose" && (
        <div className="in mt-4 p-4">
          <p>Skin Glow vous propose un autre horaire :</p><p className="t3 mt-1 first-letter:uppercase">{at(c.at)}</p>
          <div className="mt-4 grid grid-cols-2 gap-3"><button type="button" disabled={busy} className="btn btn-primary !px-2" onClick={() => run(() => answerVisit(v.token, true), "C’est noté, à très vite !")}>Accepter</button><button type="button" disabled={busy} className="btn !px-2" onClick={() => run(() => answerVisit(v.token, false), "Votre horaire ne change pas.")}>Garder le mien</button></div>
        </div>
      )}

      {open && !mode && (v.late
        ? <p className="small mt-3">Rendez-vous dans moins de 24 heures : pour tout changement, <a className="link" href={whatsapp} target="_blank" rel="noopener noreferrer">écrivez à Skin Glow</a>.</p>
        : <div className="mt-4 grid grid-cols-2 gap-3"><button type="button" className="btn !px-2" onClick={() => { setMode("move"); setError(""); setOk(""); load(); }}>Modifier</button><button type="button" className="btn !px-2" onClick={() => { setMode("cancel"); setError(""); setOk(""); }}>Annuler</button></div>)}

      {open && mode === "cancel" && <div className="in mt-4 p-4"><p>Annuler ce rendez-vous ?</p><div className="mt-4 grid grid-cols-2 gap-3"><button type="button" disabled={busy} className="btn !px-2 !text-danger" onClick={() => run(() => cancelVisit(v.token), "Votre rendez-vous est annulé.")}>{busy ? "Un instant" : "Oui, annuler"}</button><button type="button" className="btn !px-2" onClick={() => setMode("")}>Le garder</button></div></div>}

      {open && mode === "move" && (
        <div className="mt-5">
          {data ? <SlotPicker data={data} duration={v.duration} day={day} time={time} onDay={(x) => { setDay(x); setTime(""); }} onTime={setTime} /> : !error && <p className="py-10 text-center text-muted" role="status">Lecture de l’agenda</p>}
          <button type="button" disabled={!day || !time || busy} className="btn btn-primary mt-6 w-full" onClick={() => run(() => moveVisit(v.token, day, time), "Votre rendez-vous est déplacé.")}>{busy ? "Un instant" : "Valider ce nouvel horaire"}</button>
          <button type="button" className="link mx-auto mt-4 block text-muted" onClick={() => setMode("")}>Garder l’horaire actuel</button>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
    </div>
  );
}
