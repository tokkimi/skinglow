import Link from "next/link";
import { CameraIcon } from "./icons";

/** Entrée du Skin Scanner : un appareil photo dans un rond. */
export function CameraLink({ className = "" }: { className?: string }) {
  return <Link href="/skin-scanner" aria-label="Ouvrir le Skin Scanner" className={`pick size-[4.25rem] !rounded-full ${className}`}><CameraIcon /></Link>;
}
