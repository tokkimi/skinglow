import { clientIp, rateLimit } from "@/lib/rate-limit";
import { record } from "@/lib/track";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.path === "string" && body.path.startsWith("/") && !body.path.startsWith("/admin") && rateLimit(`t:${clientIp(request)}`, 60, 60_000))
    await record(request, "view", { path: body.path.slice(0, 120), ref: String(body.ref ?? "").slice(0, 80) });
  return new Response(null, { status: 204 });
}
