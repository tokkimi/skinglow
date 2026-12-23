import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/account";

export async function GET() {
  const a = await currentAccount().catch(() => null);
  return NextResponse.json(a ? { wishlist: a.wishlist, cart: a.cart } : {}, { headers: { "Cache-Control": "no-store" } });
}
