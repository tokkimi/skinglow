import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db, type Appointment } from "@/lib/db";
import { canGoogle, connect, push } from "@/lib/google";

export async function GET(request: NextRequest) {
  const { origin, searchParams: q } = request.nextUrl;
  const back = (r: string) => { const res = NextResponse.redirect(`${origin}/admin/reglages?google=${r}`); res.cookies.delete({ name: "sg_google", path: "/api/google" }); return res; };
  if (!(await isAdmin())) return NextResponse.redirect(`${origin}/admin/connexion`);
  const state = request.cookies.get("sg_google")?.value, code = q.get("code");
  if (!canGoogle() || !state || state !== q.get("state") || !code) return back("refus");
  try {
    await connect(origin, code);
    for (const a of await db.list<Appointment>("appointments", { status: "confirme" })) if (a.starts_at && Date.parse(a.starts_at) > Date.now()) await push(a.id);
    return back("ok");
  } catch (e) { console.error("google", e instanceof Error ? e.message : e); return back("erreur"); }
}
