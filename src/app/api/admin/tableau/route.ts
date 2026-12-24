import { NextResponse } from "next/server";
import readXlsxFile from "read-excel-file/node";
import { isAdmin } from "@/lib/auth";
import { DEMO } from "@/lib/db";
import { csv, lots, MAX_LIGNES } from "@/lib/lecture";

const non = (error: string, status = 400) => NextResponse.json({ error }, { status });
/** Ouvre un fichier Excel ou CSV et le découpe pour la lecture. */
export async function POST(request: Request) {
  if (DEMO || !(await isAdmin())) return non("Reconnectez-vous à l’administration.", 401);
  const f = (await request.formData().catch(() => null))?.get("fichier");
  if (!(f instanceof File) || f.size > 4_000_000) return non("Ce fichier est trop lourd (4 Mo au plus).");
  const data = Buffer.from(await f.arrayBuffer());
  try {
    let r;
    if (/\.(csv|txt)$/i.test(f.name)) { const u = data.toString("utf8"); r = lots([{ nom: f.name, data: csv((u.includes("\uFFFD") ? data.toString("latin1") : u).replace(/^\uFEFF/, "")) }]); }
    else if (/\.xlsx$/i.test(f.name)) r = lots((await readXlsxFile(data)).map((s) => ({ nom: s.sheet, data: s.data as never })));
    else return non("Enregistrez d’abord ce fichier au format Excel (.xlsx) ou CSV.");
    if (!r.lignes) return non("Ce fichier est vide.");
    if (r.lignes > MAX_LIGNES) return non(`Ce fichier a ${r.lignes} lignes. Coupez-le en fichiers de ${MAX_LIGNES} lignes au plus.`);
    return NextResponse.json({ lots: r.lots });
  } catch (e) { console.error("tableau", e instanceof Error ? e.message : e); return non("Ce fichier ne s’ouvre pas. Enregistrez-le à nouveau en .xlsx, puis réessayez."); }
}
