"use client";
import { useState } from "react";
export type By = "whatsapp" | "email";
/** Où la cliente veut recevoir ses notifications de rendez-vous. */
export function Canal({ value = "email" }: { value?: By }) {
  const [by, setBy] = useState(value);
  return (
    <fieldset className="col-span-full">
      <legend className="label">Recevoir mes notifications par</legend>
      <input type="hidden" name="remind_by" value={by} />
      <div className="grid grid-cols-2 gap-3.5">{([["whatsapp", "WhatsApp"], ["email", "E-mail"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={by === k} onClick={() => setBy(k)} className="pick h-11 !rounded-full">{l}</button>)}</div>
    </fieldset>
  );
}
