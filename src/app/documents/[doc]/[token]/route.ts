import { docByToken, docName } from "@/lib/doc";
import { DEMO } from "@/lib/db";

/** La facture ou le reçu en PDF, ouvert depuis le lien personnel envoyé à la cliente. */
export async function GET(_: Request, { params }: { params: Promise<{ doc: string; token: string }> }) {
  const { doc, token } = await params;
  const d = !DEMO && (doc === "facture" || doc === "recu") ? await docByToken(doc, token) : null;
  if (!d) return new Response("Ce document n’est plus disponible.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(Buffer.from(await d.pdf()), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${docName(doc as "facture" | "recu", d.i)}"`, "Cache-Control": "private, no-store" } });
}
