import { clientIp, rateLimit } from "@/lib/rate-limit";
import { record } from "@/lib/track";

/** Nos propres adresses ne sont pas une provenance. */
const NOUS = /(^|\.)(skinglow-geneva\.com|skinglow(-[a-z0-9-]+)?\.vercel\.app|vercel\.com)$/;

export async function POST(request: Request) {
  // La gérante connectée à l'admin ne compte pas dans sa propre fréquentation.
  if (/(^|;\s*)sg_admin=/.test(request.headers.get("cookie") ?? "")) return new Response(null, { status: 204 });
  const body = await request.json().catch(() => null);
  if (typeof body?.path === "string" && body.path.startsWith("/") && !body.path.startsWith("/admin") && rateLimit(`t:${clientIp(request)}`, 60, 60_000))
    await record(request, "view", { path: body.path.slice(0, 120), ref: NOUS.test(String(body.ref ?? "")) ? "" : String(body.ref ?? "").slice(0, 80) });
  return new Response(null, { status: 204 });
}
