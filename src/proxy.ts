import { NextResponse, type NextRequest } from "next/server";

/** Durée maximale acceptée par les navigateurs. Prolongée à chaque visite : on ne se déconnecte qu'en appuyant sur « Se déconnecter ». */
const maxAge = 400 * 86400;
export function proxy(q: NextRequest) {
  const res = NextResponse.next();
  // Seulement à l'ouverture d'une page : une déconnexion en cours n'est jamais annulée.
  if (q.method === "GET" && q.headers.get("sec-fetch-dest") === "document")
    for (const nom of ["sg_admin", "sg_client", "sg_in"]) {
      const value = q.cookies.get(nom)?.value;
      if (value) res.cookies.set(nom, value, { httpOnly: nom !== "sg_in", secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge });
    }
  return res;
}
export const config = { matcher: ["/", "/((?!api|_next|.*\\..*).*)"] };
