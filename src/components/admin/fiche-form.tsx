"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { saveCure, saveFiche } from "@/app/admin/actions";
import { SCAN } from "@/content/skin-scan";
import { GROUPES } from "@/content/soins";
import type { Fiche } from "@/lib/db";
import { MODULES } from "@/lib/skin/engine";
import { Form } from "./ui";

type Lite = { id: string; nom: string };

/** La photo est réduite sur l'appareil avant l'envoi : une photo de téléphone pèse sinon plusieurs Mo. */
async function reduire(f: File) {
  const url = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = url; await i.decode();
    const k = Math.min(1, 1200 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    for (const q of [0.86, 0.75, 0.6]) { const d = c.toDataURL("image/jpeg", q); if (d.length < 800_000) return d; }
    return null;
  } finally { URL.revokeObjectURL(url); }
}

/** Ajouter une prestation, ou modifier celle que l'on a ajoutée. */
export function FicheForm({ id = "", f, soins, onDone }: { id?: string; f?: Fiche; soins: Lite[]; onDone?: () => void }) {
  const [groupe, setGroupe] = useState<Fiche["groupe"]>(f?.groupe ?? "complets");
  const [base, setBase] = useState(f?.soin ?? "");
  const [photo, setPhoto] = useState("");
  const [souci, setSouci] = useState("");
  const cure = groupe === "cures";
  return (
    <Form action={saveFiche} submit={id ? "Enregistrer" : "Ajouter à la carte"} onDone={onDone} className="grid grid-cols-2 gap-5">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="groupe" value={groupe} /><input type="hidden" name="photo" value={photo} />
      <fieldset className="col-span-full"><legend className="label">Catégorie</legend><div className="grid auto-rows-fr grid-cols-2 gap-3">{GROUPES.map((g) => <button key={g.id} type="button" aria-pressed={groupe === g.id} onClick={() => setGroupe(g.id)} className="pick min-h-12 px-2 text-[0.8125rem]">{g.titre}</button>)}</div></fieldset>
      <label className="col-span-full"><span className="label">Nom</span><input className="field" name="nom" required maxLength={60} defaultValue={f?.nom} /></label>
      {cure && <>
        <label className="max-sm:col-span-full"><span className="label">Soin répété</span><select className="field" name="soin" value={base} onChange={(e) => setBase(e.target.value)}><option value="">Aucun en particulier</option>{soins.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}</select></label>
        <label className="max-sm:col-span-full"><span className="label">Nombre de séances</span><input className="field" name="seances" inputMode="numeric" defaultValue={f?.seances ?? 3} /></label>
      </>}
      {!id && <>
        <label><span className="label">{cure ? "Prix de la cure (CHF)" : "Prix (CHF)"}</span><input className="field" name="price" inputMode="decimal" /></label>
        <label><span className="label">{cure ? "Séance (min)" : "Durée (min)"}</span><input className="field" name="duration" inputMode="numeric" /></label>
      </>}
      <label className="col-span-full"><span className="label">En une phrase</span><input className="field" name="court" required maxLength={110} defaultValue={f?.court} /></label>
      <label className="col-span-full"><span className="label">Description</span><textarea className="field min-h-32" name="texte" required maxLength={1500} defaultValue={f?.texte} /></label>
      <div className="col-span-full flex items-center gap-5">
        {(photo || f?.image) && <img src={photo || f?.image} alt="" className="size-20 shrink-0 rounded-[1rem] object-cover" />}
        <label className="link cursor-pointer">{photo || f?.image ? "Changer la photo" : "Ajouter une photo"}<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const x = e.target.files?.[0]; e.target.value = ""; if (!x) return; setSouci(""); const d = await reduire(x).catch(() => null); if (d) setPhoto(d); else setSouci("Cette photo ne s’ouvre pas. Essayez-en une autre."); }} /></label>
        {cure && base && !photo && !f?.image && <span className="small">Sinon, la photo du soin est reprise.</span>}
      </div>
      {souci && <p role="alert" className="col-span-full text-danger">{souci}</p>}
      {!(cure && base) && (
        <fieldset className="col-span-full"><legend className="label">Le Skin Scanner propose ce soin pour (facultatif)</legend>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">{MODULES.map((m) => <label key={m} className="flex items-start gap-2.5 text-[0.875rem]"><input type="checkbox" name="cible" value={m} defaultChecked={f?.cible.includes(m)} className="mt-0.5 size-[1.15rem] shrink-0 accent-[var(--cocoa)]" />{SCAN.modules[m].name}</label>)}</div>
        </fieldset>
      )}
      <label className="col-span-full flex items-start gap-3"><input type="checkbox" name="intensif" defaultChecked={f?.intensif} className="mt-0.5 size-[1.15rem] shrink-0 accent-[var(--cocoa)]" />Aiguilles, lame ou peeling : le scanner ne le propose pas à une peau réactive</label>
    </Form>
  );
}

/** Le prix d'une cure de la carte, réglé ici ou sur la fiche du soin répété : c'est le même. */
export function CureForm({ soin, prix }: { soin: string; prix: number | null }) {
  return (
    <Form live action={saveCure} submit="Enregistrer" small className="grid grid-cols-2 gap-4">
      <input type="hidden" name="id" value={soin} />
      <label className="col-span-full"><span className="label">Prix des 3 séances (CHF)</span><input className="field" name="cure" inputMode="decimal" defaultValue={prix ?? ""} /></label>
    </Form>
  );
}
