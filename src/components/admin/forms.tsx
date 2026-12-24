"use client";
import { useState } from "react";
import { changePassword, createInvoice, deleteClient, saveClient, saveExpense, saveSettings, saveSoin } from "@/app/admin/actions";
import { chf } from "@/lib/dates";
import type { Client } from "@/lib/db";
import type { Settings, SoinPublic } from "@/lib/settings";
import { CATEGORIES, METHODS } from "./lists";
import { tarifs } from "@/lib/tarifs";
import { Form } from "./ui";

type Done = { onDone?: () => void };

export function ClientForm({ c, onDone }: { c?: Client } & Done) {
  return (
    <Form live action={saveClient} submit="Enregistrer" onDone={onDone} className="grid grid-cols-2 gap-5">
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <label><span className="label">Prénom</span><input className="field" name="first_name" defaultValue={c?.first_name} /></label>
      <label><span className="label">Nom</span><input className="field" name="last_name" defaultValue={c?.last_name} /></label>
      <label className="max-sm:col-span-full"><span className="label">E-mail</span><input className="field" type="email" name="email" defaultValue={c?.email} /></label>
      <label className="max-sm:col-span-full"><span className="label">Téléphone</span><input className="field" type="tel" name="phone" defaultValue={c?.phone} /></label>
      <label className="col-span-full"><span className="label">Notes sur la peau et le suivi</span><textarea className="field min-h-36" name="notes" defaultValue={c?.notes} /></label>
    </Form>
  );
}
export function DeleteClient({ id }: { id: string }) {
  const [sure, setSure] = useState(false);
  return sure
    ? <div><p className="mb-3">La fiche et ses rendez-vous seront effacés définitivement.</p><Form action={deleteClient} submit="Effacer définitivement" small><input type="hidden" name="id" value={id} /></Form></div>
    : <button type="button" className="link text-danger" onClick={() => setSure(true)}>Effacer cette fiche</button>;
}

export function ExpenseForm({ today, onDone }: { today: string } & Done) {
  return (
    <Form action={saveExpense} submit="Ajouter la dépense" onDone={onDone} className="grid grid-cols-2 gap-5">
      <label><span className="label">Date</span><input className="field" type="date" name="date" defaultValue={today} required /></label>
      <label><span className="label">Montant (CHF)</span><input className="field" name="amount" inputMode="decimal" required /></label>
      <label><span className="label">Fournisseur</span><input className="field" name="supplier" /></label>
      <label><span className="label">Catégorie</span><select className="field" name="category">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label><span className="label">Dont TVA (CHF)</span><input className="field" name="vat" inputMode="decimal" /></label>
      <label><span className="label">Note</span><input className="field" name="note" /></label>
    </Form>
  );
}

type Line = { label: string; qty: string; price: string };
export function InvoiceForm({ clients, soins, today, due, from }: { clients: Client[]; soins: { id: string; nom: string; price: number | null; promo: number | null; complement?: number | null }[]; today: string; due: string; from?: { id: string; client_id: string; soins: string[] } } & Done) {
  const line = (id: string): Line => { const s = soins.find((x) => x.id === id); return { label: s?.nom ?? "", qty: "1", price: String(s?.promo ?? s?.price ?? "") }; };
  const [lines, setLines] = useState<Line[]>(from?.soins.length ? from.soins.map((id, i, all) => { const p = tarifs(all.map((x) => soins.find((s) => s.id === x) ?? { price: null, promo: null }))[i]; return { ...line(id), price: p == null ? "" : String(p) }; }) : [{ label: "", qty: "1", price: "" }]);
  const [paid, setPaid] = useState(false);
  const n = (v: string) => Number(v.replace(",", ".")) || 0;
  const put = (i: number, p: Partial<Line>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...p } : l)));
  return (
    <Form action={createInvoice} submit="Créer la facture" className="grid grid-cols-2 gap-5">
      <input type="hidden" name="appointment_id" value={from?.id ?? ""} />
      <label className="col-span-full"><span className="label">Cliente</span><select className="field" name="client_id" defaultValue={from?.client_id ?? ""} required><option value="">Choisir</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}</select></label>
      <label><span className="label">Date</span><input className="field" type="date" name="date" defaultValue={today} required /></label>
      <label><span className="label">À payer avant le</span><input className="field" type="date" name="due" defaultValue={due} /></label>
      <div className="col-span-full">
        <label className="mb-4 block"><span className="label">Ajouter un soin</span><select className="field" value="" onChange={(e) => e.target.value && setLines([...lines.filter((l) => l.label), line(e.target.value)])}><option value="">Choisir dans la carte</option>{soins.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}</select></label>
        <div className="grid gap-3">{lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_3.6rem_5.6rem] gap-2.5">
            <input className="field !px-3" name="label" aria-label="Désignation" placeholder="Désignation" value={l.label} onChange={(e) => put(i, { label: e.target.value })} />
            <input className="field !px-2 text-center" name="qty" aria-label="Quantité" inputMode="decimal" value={l.qty} onChange={(e) => put(i, { qty: e.target.value })} />
            <input className="field !px-2 text-right" name="price" aria-label="Prix unitaire" placeholder="Prix" inputMode="decimal" value={l.price} onChange={(e) => put(i, { price: e.target.value })} />
          </div>))}</div>
        <div className="mt-3 flex justify-between"><button type="button" className="link" onClick={() => setLines([...lines, { label: "", qty: "1", price: "" }])}>Ajouter une ligne</button><span className="font-medium tabular-nums">{chf(Math.round(lines.reduce((t, l) => t + n(l.qty) * n(l.price), 0) * 100) / 100)}</span></div>
      </div>
      <label className="col-span-full"><span className="label">Mention (facultatif)</span><input className="field" name="note" /></label>
      <label className="flex min-h-13 items-center gap-3"><input type="checkbox" name="paid" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="size-[1.15rem] accent-[var(--cocoa)]" />Déjà réglée</label>
      {paid && <select className="field" name="method" aria-label="Moyen de paiement">{METHODS.map((m) => <option key={m}>{m}</option>)}</select>}
    </Form>
  );
}

export function SoinForm({ s }: { s: SoinPublic }) {
  return (
    <Form live action={saveSoin} submit="Enregistrer" small className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <input type="hidden" name="id" value={s.id} />
      <label><span className="label">Prix (CHF)</span><input className="field" name="price" inputMode="decimal" defaultValue={s.price ?? ""} /></label>
      <label><span className="label">Durée (min)</span><input className="field" name="duration" inputMode="numeric" defaultValue={s.duration ?? ""} /></label>
      <label><span className="label">Prix promo</span><input className="field" name="promo" inputMode="decimal" defaultValue={s.promo ?? ""} /></label>
      <label><span className="label">Nom de la promo</span><input className="field" name="promo_label" defaultValue={s.promo_label} /></label>
      <label className="col-span-full sm:col-span-2"><span className="label">Dernier jour de la promo (facultatif)</span><input className="field" type="date" name="promo_until" defaultValue={s.promo_until ?? ""} /></label>
      {!s.cure_de && <><label><span className="label">En complément</span><input className="field" name="complement" inputMode="decimal" defaultValue={s.complement ?? ""} /></label>
      <label><span className="label">Cure de 3 séances</span><input className="field" name="cure" inputMode="decimal" defaultValue={s.cure ?? ""} /></label></>}
      <label className="col-span-full flex items-center gap-3"><input type="checkbox" name="visible" defaultChecked={s.visible} className="size-[1.15rem] accent-[var(--cocoa)]" />Visible sur le site</label>
    </Form>
  );
}

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
export function HoursForm({ s }: { s: Settings }) {
  return (
    <Form live action={saveSettings} submit="Enregistrer les horaires">
      <div className="mb-2 grid grid-cols-[6.6rem_minmax(0,1fr)_minmax(0,1fr)] gap-2 text-[0.75rem] text-muted sm:gap-3"><span /><span>Premier</span><span>Dernier</span></div>
      <div className="grid gap-4">{DAYS.map((d, i) => <DayHours key={`${d}${JSON.stringify(s.hours[i])}`} d={d} i={i} h={s.hours[i]} />)}</div>
      <label className="my-6 block"><span className="label">Un créneau proposé toutes les</span><select className="field" name="slot" defaultValue={s.slot}>{[15, 30, 45, 60].map((n) => <option key={n} value={n}>{n} minutes</option>)}</select></label>
    </Form>
  );
}
function DayHours({ d, i, h }: { d: string; i: number; h: Settings["hours"][number] }) {
  const [open, setOpen] = useState(Boolean(h)), [pause, setPause] = useState(Boolean(h?.pause));
  const T = ({ n, l, v }: { n: string; l: string; v: string }) => <input className="field heure min-w-0 !px-2.5 sm:!px-3" type="time" name={n} aria-label={`${d}, ${l}`} defaultValue={v} />;
  return (
    <div className="grid grid-cols-[6.6rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 sm:gap-3">
      <label className="flex items-center gap-2.5"><input type="checkbox" name={`open${i}`} checked={open} onChange={(e) => setOpen(e.target.checked)} className="size-[1.15rem] accent-[var(--cocoa)]" />{d}</label>
      {open ? <>{T({ n: `from${i}`, l: "premier rendez-vous", v: h?.from ?? "09:00" })}{T({ n: `to${i}`, l: "dernier rendez-vous", v: h?.to ?? "18:00" })}</> : <span className="col-span-2 py-3 text-muted">Fermé</span>}
      {open && (pause
        ? <><span className="text-[0.8125rem] text-ink-soft">Pause<button type="button" className="link ml-2 text-muted" onClick={() => setPause(false)}>Retirer</button></span>{T({ n: `pa${i}`, l: "début de la pause", v: h?.pause?.from ?? "12:00" })}{T({ n: `pb${i}`, l: "fin de la pause", v: h?.pause?.to ?? "13:00" })}</>
        : <button type="button" className="link col-start-2 col-span-2 w-fit text-[0.8125rem] text-muted" onClick={() => setPause(true)}>Ajouter une pause</button>)}
    </div>
  );
}
export function ContactForm({ s }: { s: Settings }) {
  const F = ({ k, l, type = "text", full }: { k: keyof Settings; l: string; type?: string; full?: boolean }) => <label className={full ? "col-span-full" : ""}><span className="label">{l}</span><input className="field" type={type} name={k} defaultValue={String(s[k] ?? "")} /></label>;
  return <Form live action={saveSettings} submit="Enregistrer" className="grid grid-cols-2 gap-5">{F({ k: "street", l: "Rue et numéro", full: true })}{F({ k: "zip", l: "Code postal" })}{F({ k: "city", l: "Ville" })}{F({ k: "phone", l: "Téléphone et WhatsApp", type: "tel" })}{F({ k: "instagram", l: "Instagram" })}{F({ k: "email", l: "E-mail (reçoit les demandes)", type: "email", full: true })}</Form>;
}
export function LegalForm({ s }: { s: Settings }) {
  return (
    <Form live action={saveSettings} submit="Enregistrer" className="grid grid-cols-2 gap-5">
      <label className="col-span-full"><span className="label">Raison sociale ou nom complet</span><input className="field" name="legal_name" defaultValue={s.legal_name} /></label>
      <label><span className="label">Numéro IDE</span><input className="field" name="ide" placeholder="CHE-000.000.000" defaultValue={s.ide} /></label>
      <label><span className="label">TVA (%)</span><input className="field" name="vat_rate" inputMode="decimal" defaultValue={s.vat_rate} /></label>
      <label className="col-span-full"><span className="label">IBAN affiché sur les factures</span><input className="field" name="iban" defaultValue={s.iban} /></label>
      <p className="small col-span-full">Laissez la TVA à 0 si le cabinet n’y est pas assujetti.</p>
    </Form>
  );
}
export function MessagesForm({ s }: { s: Settings }) {
  return (
    <Form live action={saveSettings} submit="Enregistrer les messages" className="grid gap-5">
      <label><span className="label">Confirmation, objet</span><input className="field" name="confirm_subject" defaultValue={s.confirm_subject} /></label>
      <label><span className="label">Confirmation, message</span><textarea className="field min-h-60" name="confirm" defaultValue={s.confirm} /></label>
      <label><span className="label">Rappel, objet</span><input className="field" name="reminder_subject" defaultValue={s.reminder_subject} /></label>
      <label><span className="label">Rappel, message</span><textarea className="field min-h-60" name="reminder" defaultValue={s.reminder} /></label>
      <label className="flex items-start gap-3"><input type="checkbox" name="auto_reminders" defaultChecked={s.auto_reminders} className="mt-1 size-[1.15rem] shrink-0 accent-[var(--cocoa)]" />Envoyer le rappel par e-mail la veille, automatiquement</label>
      <p className="small">Remplacés automatiquement : {"{prenom} {date} {heure} {soin} {adresse} {telephone}"}</p>
    </Form>
  );
}
export function PasswordForm() {
  return <Form action={changePassword} submit="Changer le mot de passe" className="grid gap-5"><label><span className="label">Mot de passe actuel</span><input className="field" type="password" name="current" autoComplete="current-password" required /></label><label><span className="label">Nouveau mot de passe</span><input className="field" type="password" name="password" autoComplete="new-password" minLength={10} required /></label></Form>;
}
