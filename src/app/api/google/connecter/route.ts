import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { canGoogle, consentUrl } from "@/lib/google";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  if (!(await isAdmin())) return NextResponse.redirect(`${origin}/admin/connexion`);
  if (!canGoogle()) return NextResponse.redirect(`${origin}/admin/reglages?google=indisponible`);
  const state = randomBytes(24).toString("hex");
  const res = NextResponse.redirect(consentUrl(origin, state));
  res.cookies.set("sg_google", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/google", maxAge: 600 });
  return res;
}
