import { db, DEMO } from "@/lib/db";

/** Photo d'une prestation, envoyée depuis l'admin. Une nouvelle photo a toujours une nouvelle adresse. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const p = await db.one<{ id: string; data: string }>("photos", { id }).catch(() => null);
  if (!p) return new Response(null, { status: 404 });
  return new Response(Buffer.from(p.data, "base64"), { headers: { "Content-Type": "image/jpeg", "Cache-Control": DEMO ? "no-store" : "public, max-age=31536000, immutable" } });
}
