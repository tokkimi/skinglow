import "server-only";
import { createHash } from "node:crypto";
import { db, DEMO } from "./db";
import { today } from "./dates";
import { clientIp } from "./rate-limit";

/** Mesure sans cookie : une empreinte du jour, impossible à relier d'un jour à l'autre. */
export async function record(request: { headers: Headers }, type: "view" | "scan" | "booking", extra: { path?: string; ref?: string; data?: object } = {}) {
  if (DEMO) return;
  const ua = request.headers.get("user-agent") ?? "";
  if (/bot|crawl|spider|preview|headless|lighthouse/i.test(ua)) return;
  const visitor = createHash("sha256").update(`${process.env.APP_SECRET}|${today()}|${clientIp(request as Request)}|${ua}`).digest("hex").slice(0, 16);
  await db.insert("events", { type, path: extra.path ?? "", ref: extra.ref ?? "", device: /mobi|android|iphone/i.test(ua) ? "Mobile" : /ipad|tablet/i.test(ua) ? "Tablette" : "Ordinateur", visitor, data: extra.data ?? {} } as object).catch((e) => console.error("track", e));
}
