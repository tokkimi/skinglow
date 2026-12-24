import type { Metadata } from "next";
import { Booking } from "@/components/site/booking";
import { publicData } from "@/lib/settings";

export const metadata: Metadata = { title: "Prendre rendez-vous", description: "Réservez votre soin du visage en ligne chez Skin Glow, cabinet privé à Chêne-Bourg, Genève. Choisissez votre soin, le jour et l’heure.", alternates: { canonical: "/rendez-vous" } };

export default async function RendezVous({ searchParams }: PageProps<"/rendez-vous">) {
  const q = (await searchParams).soins;
  const { soins } = await publicData();
  return <section className="px-3 pb-20 pt-6"><h1 className="sr-only">Prendre rendez-vous</h1><div className="up mx-auto max-w-[34rem]"><Booking initial={String(q ?? "").split(",").filter((id) => soins.some((x) => x.id === id))} /></div></section>;
}
