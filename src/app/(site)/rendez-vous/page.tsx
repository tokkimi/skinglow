import type { Metadata } from "next";
import { BookingForm } from "@/components/site/booking-form";
import { DEMO } from "@/lib/db";
import { publicData } from "@/lib/settings";
import { hasHours } from "@/lib/slots";
import { busySlots } from "./actions";

export const metadata: Metadata = { title: "Prendre rendez-vous", description: "Demandez votre rendez-vous chez Skin Glow, cabinet privé à Chêne-Bourg, Genève." };

export default async function RendezVous({ searchParams }: PageProps<"/rendez-vous">) {
  const q = (await searchParams).soins;
  const { settings: s, soins } = await publicData();
  const wanted = String(q ?? "").split(",").filter((id) => soins.some((x) => x.id === id)).slice(0, 5);
  return (
    <section className="wrap pb-24 pt-12 lg:pt-20">
      <h1 className="t1">Prendre rendez-vous</h1>
      <p className="lead mt-5">Choisissez vos soins et le moment qui vous arrange. Skin Glow vous confirme ensuite l’horaire.</p>
      <BookingForm
        soins={soins.map(({ id, nom, price, promo, duration }) => ({ id, nom, price, promo, duration }))}
        initial={wanted} hours={hasHours(s.hours) ? s.hours : null} step={s.slot}
        busy={await busySlots().catch(() => [])} phone={s.phone} offline={DEMO}
      />
    </section>
  );
}
