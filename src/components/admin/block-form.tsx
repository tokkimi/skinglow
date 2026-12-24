"use client";
import { useState } from "react";
import { blockTime } from "@/app/admin/actions";
import { Form } from "./ui";

/** Congé, pause ou rendez-vous personnel : les créneaux disparaissent du site. */
export function BlockForm({ day = "", onDone }: { day?: string; onDone?: () => void }) {
  const [all, setAll] = useState(true), [from, setFrom] = useState(day), [to, setTo] = useState(day);
  return (
    <Form action={blockTime} submit="Bloquer" onDone={onDone} className="grid grid-cols-2 gap-5">
      <input type="hidden" name="all" value={all ? "1" : ""} />
      <div className="col-span-full grid grid-cols-2 gap-3"><button type="button" aria-pressed={all} onClick={() => setAll(true)} className="pick min-h-12 px-2">Journée entière</button><button type="button" aria-pressed={!all} onClick={() => setAll(false)} className="pick min-h-12 px-2">Quelques heures</button></div>
      <label className="min-w-0"><span className="label">{all ? "Du" : "Jour"}</span><input className="field" type="date" name="day" required value={from} onChange={(e) => { setFrom(e.target.value); if (!to || to < e.target.value) setTo(e.target.value); }} /></label>
      {all ? <label className="min-w-0"><span className="label">Au</span><input className="field" type="date" name="until" required min={from} value={to} onChange={(e) => setTo(e.target.value)} /></label> : <span />}
      {!all && <><label className="min-w-0"><span className="label">De</span><input className="field" type="time" name="from" required defaultValue="12:00" /></label><label className="min-w-0"><span className="label">À</span><input className="field" type="time" name="to" required defaultValue="14:00" /></label></>}
      <label className="col-span-full"><span className="label">Motif, visible par vous seule</span><input className="field" name="title" maxLength={80} placeholder="Absence" /></label>
    </Form>
  );
}
