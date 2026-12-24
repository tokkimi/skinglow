"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { importRows, type ImportRow } from "@/app/admin/actions";
import type { Lecture } from "@/lib/lecture";
import type { SoinLite } from "./appointment-form";

type Fiche = ImportRow & { cle: string; ok: boolean; doute: string; soin: string };
type Page = { id: string; nom: string; image?: string; etat: "attente" | "lecture" | "lu" | "erreur"; total: number; lus: number; erreur?: string; fiches: Fiche[] };
type Travail = { page: string; corps: { image: string } | { texte: string } };

/** Assez grande pour lire une petite écriture, assez légère pour partir d'un téléphone. */
async function preparer(f: File) {
  const url = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = url; await i.decode();
    const k = Math.min(1, 2400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    for (const q of [0.88, 0.75, 0.6, 0.45]) { const d = c.toDataURL("image/jpeg", q); if (d.length < 3_600_000) return d; }
    return null;
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}
const s = (n: number) => (n > 1 ? "s" : "");

export function Importer({ soins }: { soins: SoinLite[] }) {
  const [pages, setPages] = useState<Page[]>([]);
  const [envoi, setEnvoi] = useState(false);
  const [bilan, setBilan] = useState(""), [souci, setSouci] = useState("");
  const photo = useRef<HTMLInputElement>(null), fichier = useRef<HTMLInputElement>(null), n = useRef(0);
  const maj = (id: string, f: (p: Page) => Page) => setPages((l) => l.map((p) => (p.id === id ? f(p) : p)));
  const change = (page: string, cle: string, v: Partial<Fiche>) => maj(page, (p) => ({ ...p, fiches: p.fiches.map((x) => (x.cle === cle ? { ...x, ...v } : x)) }));

  async function lire({ page, corps }: Travail) {
    maj(page, (p) => ({ ...p, etat: "lecture", erreur: undefined }));
    try {
      const r = await fetch("/api/admin/lire", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) }), d = (await r.json().catch(() => ({}))) as Partial<Lecture> & { error?: string };
      if (!r.ok || !d.lignes) throw new Error(d.error || "La lecture n’a pas abouti. Réessayez.");
      const fiches = d.lignes.map((l): Fiche => ({ cle: `f${n.current++}`, ok: true, doute: l.doute, soin: l.soin, first_name: l.prenom, last_name: l.nom, phone: l.telephone, email: l.email, day: l.jour, time: l.heure, soins: l.soins, duration: l.duree || l.soins.reduce((t, x) => t + (soins.find((y) => y.id === x)?.duration ?? 60), 0) || 60, note: [l.soin && !l.soins.length && `Soin noté : ${l.soin}`, l.note].filter(Boolean).join("\n") }));
      maj(page, (p) => ({ ...p, etat: "lu", total: p.total + d.total!, lus: p.lus + fiches.length, fiches: [...p.fiches, ...fiches] }));
      return true;
    } catch (e) { maj(page, (p) => ({ ...p, etat: "erreur", erreur: e instanceof Error && e.message !== "Failed to fetch" ? e.message : "La connexion a coupé. Réessayez." })); return false; }
  }
  async function ajouter(liste: FileList | null) {
    const files = [...(liste ?? [])];
    setBilan(""); setSouci("");
    const travaux: Travail[][] = [];
    for (const f of files) {
      const id = `p${n.current++}`, vide: Page = { id, nom: f.name, etat: "attente", total: 0, lus: 0, fiches: [] };
      if (/\.(xlsx|xls|csv|txt|numbers|ods)$/i.test(f.name)) {
        setPages((l) => [...l, vide]);
        const b = new FormData(); b.set("fichier", f);
        try {
          const r = await fetch("/api/admin/tableau", { method: "POST", body: b }), d = (await r.json()) as { lots?: string[]; error?: string };
          if (d.lots) travaux.push(d.lots.map((texte) => ({ page: id, corps: { texte } }))); else maj(id, (p) => ({ ...p, etat: "erreur", erreur: d.error }));
        } catch { maj(id, (p) => ({ ...p, etat: "erreur", erreur: "La connexion a coupé. Réessayez." })); }
      } else {
        const image = await preparer(f);
        setPages((l) => [...l, image ? { ...vide, image } : { ...vide, etat: "erreur", erreur: "Cette image ne s’ouvre pas. Reprenez-la en photo." }]);
        if (image) travaux.push([{ page: id, corps: { image } }]);
      }
    }
    // Deux documents à la fois ; les morceaux d'un même tableau se suivent, et s'arrêtent à la première erreur.
    const file = [...travaux], un = async () => { for (let t = file.shift(); t; t = file.shift()) for (const x of t) if (!(await lire(x))) break; };
    await Promise.all([un(), un()]);
  }

  const choisies = pages.flatMap((p) => p.fiches).filter((f) => f.ok), rdv = choisies.filter((f) => f.day && f.time).length, vides = choisies.filter((f) => !f.first_name.trim() && !f.last_name.trim()).length, sansHeure = choisies.filter((f) => Boolean(f.day) !== Boolean(f.time)).length;
  const enCours = pages.some((p) => p.etat === "lecture" || p.etat === "attente");
  async function enregistrer() {
    setEnvoi(true); setSouci("");
    const t = { fiches: 0, rdv: 0, deja: 0 };
    try {
      for (let i = 0; i < choisies.length; i += 15) {
        const lot = choisies.slice(i, i + 15), r = await importRows(lot.map(({ first_name, last_name, phone, email, day, time, soins, duration, note }) => ({ first_name, last_name, phone, email, day, time, soins, duration, note })));
        if (r.error) throw new Error(r.error);
        t.fiches += r.fiches; t.rdv += r.rdv; t.deja += r.deja;
        const faits = new Set(lot.map((x) => x.cle));
        setPages((l) => l.map((p) => ({ ...p, fiches: p.fiches.filter((x) => !faits.has(x.cle)) })));
      }
      setPages((l) => l.filter((p) => p.etat === "erreur" || p.fiches.length));
      setBilan(`C’est ajouté : ${t.rdv} rendez-vous, ${t.fiches} nouvelle${s(t.fiches)} fiche${s(t.fiches)}.${t.deja ? ` ${t.deja} rendez-vous déjà dans l’agenda, laissé${s(t.deja)} de côté.` : ""}`);
    } catch (e) { setSouci(e instanceof Error && e.message ? `${e.message} Ce qui est encore affiché n’est pas enregistré.` : "L’enregistrement s’est arrêté. Ce qui est encore affiché n’est pas enregistré, réessayez."); }
    setEnvoi(false);
  }

  return (
    <div className="mt-8">
      <input ref={photo} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void ajouter(e.target.files); e.target.value = ""; }} />
      <input ref={fichier} type="file" accept="image/*,.xlsx,.csv" multiple hidden onChange={(e) => { void ajouter(e.target.files); e.target.value = ""; }} />
      <div className="grid gap-3 sm:flex"><button type="button" className="btn btn-primary" onClick={() => photo.current?.click()}>Prendre une photo</button><button type="button" className="btn" onClick={() => fichier.current?.click()}>Choisir des photos ou un Excel</button></div>
      <p className="small mt-4 max-w-[40rem]">Une page par photo, à plat et bien éclairée. Les images servent seulement à la lecture, elles ne sont pas gardées.</p>
      {bilan && <div role="status" className="up mt-8 p-6"><p className="text-success">{bilan}</p><div className="mt-4 flex flex-wrap gap-3"><Link href="/admin/rendez-vous" className="btn btn-sm">Voir l’agenda</Link><Link href="/admin/clientes" className="btn btn-sm">Voir les clientes</Link></div></div>}

      {pages.map((p) => (
        <section key={p.id} className="up mt-8 p-5 sm:p-7">
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.image && <a href={p.image} onClick={(e) => { e.preventDefault(); e.currentTarget.classList.toggle("w-full"); e.currentTarget.classList.toggle("w-20"); }} aria-label="Agrandir ou réduire la photo" className="block w-20 shrink-0"><img src={p.image} alt="Document à lire" className="w-full rounded-[0.8rem]" /></a>}
            <div className="min-w-0"><p className="truncate font-medium">{p.image ? "Photo" : p.nom}</p>
              <p className="mt-1 text-[0.875rem] text-ink-soft" role="status">{p.etat === "attente" ? "En attente" : p.etat === "lecture" ? "Lecture en cours, jusqu’à une minute" : p.etat === "lu" ? (p.total ? `${p.total} ligne${s(p.total)} trouvée${s(p.total)}` : "Aucun rendez-vous trouvé sur ce document") : <span className="text-danger">{p.erreur}</span>}</p>
              {p.etat === "lu" && p.total > p.lus && <p className="mt-1 text-[0.875rem] text-cocoa">Comparez avec le document : {p.total} comptées, {p.lus} recopiées.</p>}
              {p.etat === "erreur" && p.image && <button type="button" className="link mt-2" onClick={() => void lire({ page: p.id, corps: { image: p.image! } })}>Réessayer</button>}
              {p.etat !== "lecture" && <button type="button" className="link mt-2 ml-4 first:ml-0 text-muted" onClick={() => setPages((l) => l.filter((x) => x.id !== p.id))}>Retirer</button>}</div>
          </div>
          <ul>{p.fiches.map((f) => <Carte key={f.cle} f={f} soins={soins} set={(v) => change(p.id, f.cle, v)} />)}</ul>
        </section>
      ))}

      {choisies.length > 0 && (
        <div className="up mt-8 p-5 sm:p-7">
          <p>{rdv} rendez-vous, {choisies.length} ligne{s(choisies.length)} à ajouter.</p>
          {(vides > 0 || sansHeure > 0) && <p className="mt-1 text-[0.875rem] text-cocoa">{[vides && `${vides} sans nom`, sansHeure && `${sansHeure} avec un jour ou une heure manquante`].filter(Boolean).join(", ")} : complétez ou décochez.</p>}
          {souci && <p role="alert" className="mt-1 text-danger">{souci}</p>}
          <button type="button" className="btn btn-primary mt-4 w-full" disabled={envoi || enCours || vides > 0 || sansHeure > 0} onClick={() => void enregistrer()}>{envoi ? "Enregistrement en cours" : enCours ? "Lecture en cours" : "Tout ajouter"}</button>
          <p className="small mt-3">Les rendez-vous passés sont notés « Venue ». Aucun message ne part maintenant ; celles qui ont un e-mail recevront le rappel la veille.</p>
        </div>
      )}
    </div>
  );
}

function Carte({ f, soins, set }: { f: Fiche; soins: SoinLite[]; set: (v: Partial<Fiche>) => void }) {
  const I = (k: "first_name" | "last_name" | "phone" | "email" | "day" | "time", l: string, type = "text", cls = "") => <label className={`min-w-0 ${cls}`}><span className="label">{l}</span><input className="field min-w-0" type={type} value={f[k]} onChange={(e) => set({ [k]: e.target.value })} /></label>;
  return (
    <li className={`mt-6 border-t border-line pt-6 ${f.ok ? "" : "opacity-45"}`}>
      <label className="flex items-start gap-3"><input type="checkbox" checked={f.ok} onChange={(e) => set({ ok: e.target.checked })} className="mt-0.5 size-[1.15rem] shrink-0 accent-[var(--cocoa)]" /><span className="font-medium">{`${f.first_name} ${f.last_name}`.trim() || "Nom à compléter"}{f.time && `, ${f.time}`}</span></label>
      {f.doute && <p className="mt-2 text-[0.8125rem] text-cocoa">À vérifier : {f.doute}</p>}
      {f.ok && <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {I("first_name", "Prénom")}{I("last_name", "Nom")}{I("day", "Jour", "date")}{I("time", "Heure", "time")}
        <label className="col-span-full min-w-0 lg:col-span-2"><span className="label">Soin{f.soin && ` (écrit : ${f.soin})`}</span><select className="field" value={f.soins.length > 1 ? "+" : (f.soins[0] ?? "")} onChange={(e) => { const x = soins.find((y) => y.id === e.target.value); set({ soins: x ? [x.id] : [], ...(x?.duration ? { duration: x.duration } : {}) }); }}><option value="">À préciser</option>{f.soins.length > 1 && <option value="+">{f.soins.map((x) => soins.find((y) => y.id === x)?.nom).join(", ")}</option>}{soins.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select></label>
        {I("phone", "Téléphone", "tel", "max-sm:col-span-full")}{I("email", "E-mail", "email", "max-sm:col-span-full")}
      </div>}
    </li>
  );
}
