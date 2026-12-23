import type { Metadata } from "next";
import { Espace } from "@/components/site/espace";
import { currentAccount, myAppointments } from "@/lib/account";
import { DEMO } from "@/lib/db";
import { publicData, whatsapp } from "@/lib/settings";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };

export default async function MonEspace({ searchParams }: PageProps<"/mon-espace">) {
  const vue = String((await searchParams).vue ?? "");
  const [a, { settings }] = await Promise.all([currentAccount(), publicData()]);
  return (
    <Espace
      key={vue} vue={vue} demo={DEMO} whatsapp={whatsapp(settings, "Bonjour, ")}
      account={a && { first_name: a.first_name, last_name: a.last_name, email: a.email, phone: a.phone, remind_by: a.remind_by }}
      appointments={a ? await myAppointments(a) : []}
    />
  );
}
