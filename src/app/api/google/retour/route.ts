import { NextResponse, type NextRequest } from "next/server";
import { readSettings } from "@/lib/settings";
import { isAdmin } from "@/lib/auth";
import { canGoogle, connect, pushAll, syncPauses } from "@/lib/google";

export async function GET(request: NextRequest) {
  const { origin, searchParams: q } = request.nextUrl;
  const back = (r: string) => { const res = NextResponse.redirect(`${origin}/admin/reglages?google=${r}`); res.cookies.delete({ name: "sg_google", path: "/api/google" }); return res; };
  if (!(await isAdmin())) return NextResponse.redirect(`${origin}/admin/connexion`);
  const state = request.cookies.get("sg_google")?.value, code = q.get("code");
  if (!canGoogle() || !state || state !== q.get("state") || !code) return back("refus");
  try {
    await connect(origin, code);
    await pushAll();
    await syncPauses((await readSettings()).hours);
    return back("ok");
  } catch (e) { console.error("google", e instanceof Error ? e.message : e); return back("erreur"); }
}
