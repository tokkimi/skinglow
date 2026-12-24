"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { State } from "@/app/admin/actions";
import { Close } from "../site/icons";

/** Formulaire d'admin : bouton, message de retour, fermeture après succès. */
export function Form({ action, submit, children, className = "", onDone, small, live }: { action: (s: State, f: FormData) => Promise<State>; submit: string; children: React.ReactNode; className?: string; onDone?: () => void; small?: boolean; live?: boolean }) {
  const [state, run, pending] = useActionState(action, null);
  const cb = useRef(onDone);
  cb.current = onDone;
  const form = useRef<HTMLFormElement>(null), dirty = useRef(false);
  useEffect(() => { if (state?.ok) { dirty.current = false; cb.current?.(); } }, [state]);
  // Une valeur changée depuis un autre appareil s'affiche ici, sauf si l'on est en train d'écrire.
  useEffect(() => { if (live && !dirty.current && !pending) form.current?.reset(); });
  return (
    <form ref={form} className={className} onInput={() => { dirty.current = true; }} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => run(f)); }}>
      {children}
      <div className="col-span-full flex flex-wrap items-center gap-x-4 gap-y-2">
        <button className={`btn btn-primary ${small ? "btn-xs" : "btn-sm"}`} disabled={pending}>{pending ? "Un instant" : submit}</button>
        {state?.ok && <span role="status" className="text-success">{state.ok}</span>}
        {state?.error && <span role="alert" className="text-danger">{state.error}</span>}
      </div>
    </form>
  );
}

export function Modal({ label, title, children, className = "btn btn-sm" }: { label: React.ReactNode; title: string; children: (close: () => void) => React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      <dialog ref={ref} tabIndex={-1} autoFocus onClose={close} onClick={(e) => e.target === ref.current && close()} className="m-auto max-h-[92dvh] w-[min(42rem,calc(100vw-1.5rem))] overflow-y-auto rounded-[1.75rem] bg-bg p-0 text-left text-ink backdrop:bg-[#2b211a]/45">
        {open && (
          <div className="p-6 sm:p-9">
            <div className="mb-6 flex items-start justify-between gap-4"><h2 className="t3">{title}</h2><button type="button" onClick={close} aria-label="Fermer" className="croix -mr-3 -mt-2 shrink-0"><Close /></button></div>
            {children(close)}
          </div>
        )}
      </dialog>
    </>
  );
}

export function Confirm({ children, ask, action, id, className = "link text-danger" }: { children: React.ReactNode; ask: string; action: (f: FormData) => Promise<unknown>; id: string; className?: string }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className={className} onClick={() => setSure(true)}>{children}</button>;
  return <form action={async (f) => { await action(f); setSure(false); }} className="flex flex-wrap items-center gap-3"><input type="hidden" name="id" value={id} /><span>{ask}</span><button className="btn btn-xs text-danger">Oui</button><button type="button" onClick={() => setSure(false)} className="link">Non</button></form>;
}
