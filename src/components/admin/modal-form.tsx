"use client";
import { cloneElement, type ReactElement } from "react";
import { Modal } from "./ui";
/** Fenêtre autour d'un formulaire rendu par le serveur, refermée quand il aboutit. */
export function ModalForm({ label, title, primary, children }: { label: string; title: string; primary?: boolean; children: ReactElement<{ onDone?: () => void }> }) {
  return <Modal label={label} title={title} className={`btn btn-sm ${primary ? "btn-primary" : ""}`}>{(close) => cloneElement(children, { onDone: close })}</Modal>;
}
