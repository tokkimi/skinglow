"use client";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useMemo, useState } from "react";
import { deleteAccount, openExample, saveProfile, signIn, signOut, signUp } from "@/app/(site)/mon-espace/actions";
import type { Account, ApptStatus } from "@/lib/db";
import type { MyAppointment } from "@/lib/account";
import { addDays, chf, dayOf, longDay, timeOf, today, weekday } from "@/lib/dates";
import { BookLink } from "./book-link";
import { Arrow, Bag, Close, Heart } from "./icons";
import { Photo } from "./photo";
import { Price } from "./price";
import { MAX_CART, SoinLink, useSoins } from "./soins-provider";

type Me = Pick<Account, "first_name" | "last_name" | "email" | "phone" | "remind_by">;
const VUES = [["agenda", "Agenda"], ["wishlist", "Wishlist"], ["panier", "Panier"], ["profil", "Profil"]] as const;
const ETAT: Record<ApptStatus, string> = { demande: "En attente de confirmation", confirme: "Confirmé", honore: "Terminé", annule: "Annulé", absent: "Manqué" };
const MOMENT: Record<string, string> = { matin: "le matin", "apres-midi": "l’après-midi", "fin-journee": "en fin de journée" };

export function Espace({ account, appointments, vue, demo, whatsapp }: { account: Me | null; appointments: MyAppointment[]; vue: string; demo: boolean; whatsapp: string }) {
  const { wishlist, cart, ready, sync } = useSoins();
  const who = account?.email;
  useEffect(() => { if (who) sync(); }, [who, sync]);
  const [v, setV] = useState(VUES.find(([k]) => k === vue)?.[0] ?? "agenda");
  const n = { wishlist: wishlist.length, panier: cart.length } as Record<string, number>;
  return (
    <section className="wrap max-w-[62rem] pb-28 pt-9 lg:pt-14">
      <h1 className="t2 text-center">{account ? `Bonjour ${account.first_name}` : "Mon espace"}</h1>
      <div className="mt-7 grid grid-cols-4 gap-2 sm:gap-3.5">
        {VUES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={v === k} onClick={() => setV(k)} className="pick h-12 !rounded-full px-0.5 text-[0.75rem] min-[380px]:text-[0.8125rem]">{l}{ready && n[k] ? <span className="ml-1 tabular-nums opacity-60">{n[k]}</span> : null}</button>
        ))}
      </div>
      <div className="mt-9">
        {v === "wishlist" && <Wishlist toCart={() => setV("panier")} />}
        {v === "panier" && <Panier />}
        {v === "agenda" && (account ? <Agenda list={appointments} whatsapp={whatsapp} /> : <Entree demo={demo} whatsapp={whatsapp} />)}
        {v === "profil" && (account ? <Profil me={account} /> : <Entree demo={demo} whatsapp={whatsapp} />)}
      </div>
    </section>
  );
}

function Vide({ texte }: { texte: string }) {
  return <div className="up mx-auto max-w-md px-6 py-12 text-center"><p className="text-ink-soft">{texte}</p><Link href="/soins" className="btn mt-6">Découvrir les soins</Link></div>;
}

function Wishlist({ toCart }: { toCart: () => void }) {
  const { soins, wishlist, cart, wish, basket, ready } = useSoins();
  const list = wishlist.map((id) => soins.find((s) => s.id === id)!);
  if (!ready) return null;
  if (!list.length) return <Vide texte="Touchez le cœur d’un soin pour le retrouver ici." />;
  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
        {list.map((s) => {
          const on = cart.includes(s.id);
          return (
            <li key={s.id} className="up relative flex flex-col p-2 !rounded-[1.35rem]">
              <SoinLink id={s.id} className="block shrink-0"><span className="block aspect-[4/5] overflow-hidden rounded-[1rem]"><Photo src={s.image} pos={s.pos} sizes="(min-width: 1024px) 15rem, 48vw" className="h-full w-full" /></span><span className="t3 block px-2 pt-3">{s.nom}</span></SoinLink>
              <button type="button" aria-label={`Retirer ${s.nom} de ma wishlist`} onClick={() => wish(s.id)} className="absolute right-3.5 top-3.5 grid size-10 place-items-center rounded-full bg-bg/90 text-cocoa"><Heart on /></button>
              <button type="button" aria-pressed={on} disabled={!on && cart.length >= MAX_CART} onClick={() => basket(s.id)} className="pick mx-1 mb-1 mt-auto h-10 !rounded-full px-1 text-[0.75rem] [margin-top:0.9rem]">{on ? "Dans le panier" : "Ajouter au panier"}</button>
            </li>
          );
        })}
      </ul>
      <BookLink ids={wishlist.slice(0, MAX_CART)} className="btn btn-primary mx-auto mt-10 !flex w-fit">Prendre rendez-vous</BookLink>
      {cart.length > 0 && <button type="button" onClick={toCart} className="btn mx-auto mt-4 !flex"><Bag />Voir mon panier</button>}
    </>
  );
}

function Panier() {
  const { soins, cart, basket, ready } = useSoins();
  const list = cart.map((id) => soins.find((s) => s.id === id)!);
  if (!ready) return null;
  if (!list.length) return <Vide texte="Réunissez plusieurs soins ici, puis réservez-les en une seule fois." />;
  const priced = list.every((s) => s.price != null), min = list.every((s) => s.duration) ? list.reduce((n, s) => n + s.duration!, 0) : 0;
  return (
    <div className="mx-auto max-w-xl">
      <ul className="grid gap-4">
        {list.map((s) => (
          <li key={s.id} className="up flex items-center gap-4 p-2.5 !rounded-[1.35rem]">
            <Photo src={s.image} pos={s.pos} sizes="5rem" className="size-[4.75rem] shrink-0 rounded-[1rem]" />
            <div className="min-w-0 grow"><SoinLink id={s.id} className="t3">{s.nom}</SoinLink><Price s={s} className="text-[0.8125rem]" /></div>
            <button type="button" aria-label={`Retirer ${s.nom} du panier`} onClick={() => basket(s.id)} className="grid size-11 shrink-0 place-items-center text-muted hover:text-ink"><Close /></button>
          </li>
        ))}
      </ul>
      {(priced || min > 0) && <p className="mt-6 flex justify-between border-t border-line pt-5"><span>{min ? `Environ ${min} min` : "Total"}</span>{priced && <span className="font-medium">{chf(list.reduce((n, s) => n + (s.promo ?? s.price!), 0))}</span>}</p>}
      <BookLink ids={cart} className="btn btn-primary mt-7 w-full">Réserver {list.length > 1 ? `ces ${list.length} soins` : "ce soin"}</BookLink>
      <p className="small mt-3 text-center">Le règlement se fait au cabinet.</p>
    </div>
  );
}

function Agenda({ list, whatsapp }: { list: MyAppointment[]; whatsapp: string }) {
  const { soins } = useSoins();
  const now = today();
  const rows = useMemo(() => list.map((a) => ({ ...a, day: a.starts_at ? dayOf(a.starts_at) : a.preference.split("|")[0], when: a.starts_at ? `à ${timeOf(a.starts_at)}` : (MOMENT[a.preference.split("|")[1]] ?? "") })).sort((a, b) => a.day.localeCompare(b.day)), [list]);
  const next = rows.filter((r) => r.day >= now && (r.status === "confirme" || r.status === "demande")), past = rows.filter((r) => !next.includes(r)).reverse();
  const [month, setMonth] = useState((next[0]?.day ?? now).slice(0, 7));
  const [day, setDay] = useState("");
  const first = `${month}-01`, start = addDays(first, -weekday(first));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((_, i, a) => i < 35 || a[35].startsWith(month));
  const move = (d: number) => { setMonth(addDays(`${month}-15`, d * 30).slice(0, 7)); setDay(""); };
  const names = (ids: string[]) => ids.map((id) => soins.find((s) => s.id === id)?.nom ?? id).join(", ");
  const shown = day ? rows.filter((r) => r.day === day) : next;
  const Row = ({ r }: { r: (typeof rows)[number] }) => (
    <li className="border-b border-line py-4 last:border-0"><p className="first-letter:uppercase">{longDay(r.day)} {r.when}</p><p className="mt-0.5 text-ink-soft">{names(r.soins)}</p><p className={`small mt-0.5 ${r.status === "confirme" ? "!text-success" : ""}`}>{ETAT[r.status]}</p></li>
  );
  return (
    <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
      <div className="up self-start p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Mois précédent" onClick={() => move(-1)} className="grid size-11 place-items-center"><Arrow back /></button>
          <h2 className="t3 first-letter:uppercase">{new Intl.DateTimeFormat("fr-CH", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${first}T12:00Z`))}</h2>
          <button type="button" aria-label="Mois suivant" onClick={() => move(1)} className="grid size-11 place-items-center"><Arrow /></button>
        </div>
        <div className="mt-2 grid grid-cols-7 text-center text-[0.75rem] text-muted" aria-hidden="true">{["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((d) => <span key={d} className="py-2">{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d) => {
            const has = rows.some((r) => r.day === d && r.status !== "annule"), out = !d.startsWith(month);
            const look = `relative mx-auto grid size-10 place-items-center rounded-full tabular-nums ${out ? "text-line-strong" : ""} ${d === now ? "font-bold" : ""}`;
            return has ? <button key={d} type="button" aria-pressed={day === d} aria-label={`${longDay(d)}, rendez-vous`} onClick={() => setDay(day === d ? "" : d)} className={`${look} shadow-[var(--in-sm)] aria-pressed:bg-ink aria-pressed:text-white`}>{Number(d.slice(8))}<span className="absolute bottom-1 size-1 rounded-full bg-cocoa" /></button> : <span key={d} className={look}>{Number(d.slice(8))}</span>;
          })}
        </div>
      </div>
      <div>
        <h2 className="t3">{day ? "Ce jour-là" : "À venir"}</h2>
        <ul className="mt-1">{shown.map((r) => <Row key={r.id} r={r} />)}</ul>
        {!shown.length && <p className="mt-3 text-muted">Aucun rendez-vous prévu.</p>}
        <div className="mt-5 flex flex-wrap gap-3.5"><BookLink className="btn btn-primary btn-sm">Prendre rendez-vous</BookLink>{next.length > 0 && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Déplacer un rendez-vous</a>}</div>
        {!day && past.length > 0 && <details className="mt-8 border-t border-line pt-4"><summary className="link w-fit">Mes soins passés</summary><ul className="mt-1">{past.map((r) => <Row key={r.id} r={r} />)}</ul></details>}
      </div>
    </div>
  );
}

function Rappel({ value }: { value: "whatsapp" | "email" }) {
  const [by, setBy] = useState(value);
  return <fieldset className="col-span-full"><legend className="label">Recevoir mes rappels par</legend><input type="hidden" name="remind_by" value={by} /><div className="grid grid-cols-2 gap-3.5">{([["whatsapp", "WhatsApp"], ["email", "E-mail"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={by === k} onClick={() => setBy(k)} className="pick h-11 !rounded-full">{l}</button>)}</div></fieldset>;
}
type Act = typeof signIn;
/** Garde la saisie en place quand le serveur signale une erreur. */
function useForm(action: Act) {
  const [state, run, pending] = useActionState(action, null);
  return { state, pending, onSubmit: (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => run(f)); } };
}

function Entree({ demo, whatsapp }: { demo: boolean; whatsapp: string }) {
  const [neuf, setNeuf] = useState(false);
  const [ref, setRef] = useState("");
  const { wishlist, cart } = useSoins();
  const a = useForm(signIn), b = useForm(signUp), f = neuf ? b : a;
  useEffect(() => { try { const r = sessionStorage.getItem("sg-ref"); if (r) { setRef(r); setNeuf(true); } } catch {} }, []);
  return (
    <div className="up mx-auto max-w-md p-6 sm:p-9">
      <div className="grid grid-cols-2 gap-3.5">{([[false, "Se connecter"], [true, "Créer un compte"]] as const).map(([k, l]) => <button key={l} type="button" aria-pressed={neuf === k} onClick={() => setNeuf(k)} className="pick h-11 !rounded-full px-1 text-[0.8125rem]">{l}</button>)}</div>
      <form key={String(neuf)} onSubmit={f.onSubmit} className="mt-7 grid grid-cols-2 gap-4">
        <input type="hidden" name="lists" value={JSON.stringify({ wishlist, cart })} /><input type="hidden" name="ref" value={ref} />
        {neuf && <><label><span className="label">Prénom</span><input className="field" name="first_name" required autoComplete="given-name" maxLength={60} /></label><label><span className="label">Nom</span><input className="field" name="last_name" required autoComplete="family-name" maxLength={60} /></label></>}
        <label className="col-span-full"><span className="label">E-mail</span><input className="field" type="email" name="email" required autoComplete="email" maxLength={120} /></label>
        {neuf && <label className="col-span-full"><span className="label">Téléphone</span><input className="field" type="tel" name="phone" required autoComplete="tel" maxLength={21} /></label>}
        <label className="col-span-full"><span className="label">Mot de passe{neuf && ", 8 caractères au moins"}</span><input className="field" type="password" name="password" required minLength={neuf ? 8 : 1} autoComplete={neuf ? "new-password" : "current-password"} /></label>
        {neuf && <Rappel value="whatsapp" />}
        {f.state?.error && <p role="alert" className="col-span-full text-danger">{f.state.error}</p>}
        <button className="btn btn-primary col-span-full mt-1" disabled={f.pending}>{f.pending ? "Un instant" : neuf ? "Créer mon espace" : "Se connecter"}</button>
      </form>
      {!neuf && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="link small mx-auto mt-5 block w-fit">Mot de passe oublié ? Écrivez-nous</a>}
      {demo && <form action={openExample} className="mt-6 border-t border-line pt-5 text-center"><button className="btn btn-sm">Voir un espace d’exemple</button></form>}
    </div>
  );
}

function Profil({ me }: { me: Me }) {
  const f = useForm(saveProfile);
  const { forget } = useSoins();
  const [sure, setSure] = useState(false);
  return (
    <div className="up mx-auto max-w-md p-6 sm:p-9">
      <form onSubmit={f.onSubmit} className="grid grid-cols-2 gap-4">
        <label><span className="label">Prénom</span><input className="field" name="first_name" required defaultValue={me.first_name} maxLength={60} /></label>
        <label><span className="label">Nom</span><input className="field" name="last_name" required defaultValue={me.last_name} maxLength={60} /></label>
        <p className="col-span-full"><span className="label">E-mail</span><span className="text-ink-soft">{me.email}</span></p>
        <label className="col-span-full"><span className="label">Téléphone</span><input className="field" type="tel" name="phone" required defaultValue={me.phone} maxLength={21} /></label>
        <Rappel value={me.remind_by} />
        <details className="col-span-full"><summary className="link w-fit">Changer mon mot de passe</summary><div className="mt-4 grid gap-4"><label><span className="label">Mot de passe actuel</span><input className="field" type="password" name="password" autoComplete="current-password" /></label><label><span className="label">Nouveau mot de passe</span><input className="field" type="password" name="new_password" autoComplete="new-password" /></label></div></details>
        {f.state?.error && <p role="alert" className="col-span-full text-danger">{f.state.error}</p>}
        {f.state?.ok && <p role="status" className="col-span-full text-success">{f.state.ok}</p>}
        <button className="btn btn-primary col-span-full" disabled={f.pending}>Enregistrer</button>
      </form>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <form action={signOut} onSubmit={forget}><button className="link">Se déconnecter</button></form>
        {sure ? <form action={deleteAccount} onSubmit={forget} className="flex items-center gap-4"><button className="link text-danger">Supprimer définitivement</button><button type="button" className="link" onClick={() => setSure(false)}>Annuler</button></form> : <button type="button" className="link text-muted" onClick={() => setSure(true)}>Supprimer mon compte</button>}
      </div>
    </div>
  );
}
