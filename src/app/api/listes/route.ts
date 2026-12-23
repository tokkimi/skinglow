import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/account";

export async function GET() {
  // Une panne passagère ne doit pas ressembler à une déconnexion.
  const a = await currentAccount().catch(() => undefined);
  return NextResponse.json(a ? { wishlist: a.wishlist, cart: a.cart } : a === null ? { inconnue: true } : {}, { headers: { "Cache-Control": "no-store" } });
}
