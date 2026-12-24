import { canWhatsapp } from "@/lib/whatsapp";
import { NextResponse } from "next/server";
import { busySlots } from "@/lib/agenda";
import { currentAccount } from "@/lib/account";
import { DEMO } from "@/lib/db";
import { address, publicData, whatsapp } from "@/lib/settings";
import { hasHours, PROVISOIRES } from "@/lib/slots";

/** Tout ce qu'il faut pour prendre rendez-vous : horaires, créneaux occupés (sans aucun nom) et coordonnées si elle est connectée. */
export async function GET() {
  const [{ settings: s }, busy, a] = await Promise.all([publicData(), busySlots().catch(() => []), currentAccount().catch(() => null)]);
  return NextResponse.json({
    hours: hasHours(s.hours) ? s.hours : PROVISOIRES, sure: hasHours(s.hours), step: s.slot, busy, address: address(s), street: Boolean(s.street), offline: DEMO, wa: canWhatsapp(), whatsapp: whatsapp(s),
    me: a && { first_name: a.first_name, last_name: a.last_name, email: a.email, phone: a.phone, remind_by: a.remind_by },
  }, { headers: { "Cache-Control": "no-store" } });
}
