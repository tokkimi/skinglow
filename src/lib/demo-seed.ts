import { addDays, today, toInstant, weekday } from "./dates";

type Write = (op: string, table: string, data: object) => Promise<unknown>;

/** Données entièrement fictives : elles servent à montrer l'admin avant que la base soit branchée. */
export async function seed(write: Write) {
  const t = today();
  let r = 7;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  await write("insert", "settings", { id: 1, data: { hours: [null, ...Array(4).fill({ from: "09:30", to: "18:30" }), { from: "10:00", to: "16:00" }, null] } });

  const people = ["Alba", "Bianca", "Clara", "Dalia", "Elsa", "Flora", "Gaïa", "Hana"];
  const clients: string[] = [];
  for (const [i, first_name] of people.entries())
    clients.push(((await write("insert", "clients", { first_name, last_name: "Démo", email: `${first_name.normalize("NFD").replace(/\W/g, "").toLowerCase()}@example.com`, phone: `+41 79 000 00 ${10 + i}` })) as { id: string }).id);

  // L'exemple d'espace client ouvert aux visiteurs tant que la base n'est pas branchée.
  const demo = (await write("insert", "accounts", { email: "alba@example.com", password_hash: "-", first_name: "Alba", last_name: "Démo", phone: "+41 79 000 00 10", wishlist: ["korean-glass-skin", "hydralips"], cart: ["hydraskin", "drainage-lymphatique"] })) as { id: string };
  await write("update", "clients", { id: clients[0], account_id: demo.id });
  for (const [d, h, s, status] of [[-38, "11:00", "hydraskin", "honore"], [-12, "14:30", "nanoneedling", "honore"], [5, "10:30", "korean-glass-skin", "confirme"], [26, "16:00", "hydraskin", "demande"]] as const)
    await write("insert", "appointments", { client_id: clients[0], account_id: demo.id, soins: [s], starts_at: toInstant(addDays(t, d), h), status });

  const care = ["korean-glass-skin", "hydraskin", "biorepeel", "microneedling", "nanoneedling", "dermaplaning", "hydralips", "drainage-lymphatique"];
  const price = [150, 120, 130, 200, 110, 90, 80, 90];
  let k = 0;
  for (let d = -75; d <= 12; d++) {
    const day = addDays(t, d);
    if ([0, 6].includes(weekday(day)) || rnd() < 0.35) continue;
    const n = 1 + Math.floor(rnd() * 2.4);
    for (let j = 0; j < n; j++) {
      const c = Math.floor(rnd() * clients.length), s = Math.floor(rnd() * care.length);
      const status = d < 0 ? (rnd() < 0.93 ? "honore" : "absent") : "confirme";
      const a = (await write("insert", "appointments", { client_id: clients[c], soins: [care[s]], starts_at: toInstant(day, `${10 + j * 2}:${rnd() < 0.5 ? "00" : "30"}`), duration: 60, status, source: rnd() < 0.4 ? "scan" : "site", seen_at: new Date().toISOString(), remind_by: rnd() < 0.6 ? "whatsapp" : "email" })) as { id: string };
      if (status === "honore") {
        const paid = d < -4 || rnd() < 0.6;
        await write("insert", "invoices", { client_id: clients[c], appointment_id: a.id, date: day, due: addDays(day, 10), lines: [{ label: SOIN[care[s]], qty: 1, price: price[s] }], total: price[s], status: paid ? "payee" : "a_payer", paid_at: paid ? day : null, method: paid ? ["TWINT", "Carte", "Espèces"][k++ % 3] : "" });
      }
    }
  }
  await write("insert", "appointments", { client_id: clients[1], soins: ["korean-glass-skin"], preference: `${addDays(t, 6)}|apres-midi`, status: "demande", source: "scan", message: "Observations du scan : éclat, déshydratation." });
  await write("insert", "appointments", { client_id: clients[5], soins: ["biorepeel"], starts_at: toInstant(addDays(t, 8), "11:00"), status: "demande", source: "site", message: "Première visite." });

  for (const [ago, supplier, category, amount] of [[70, "Fournisseur Démo", "Produits", 420], [58, "Régie Démo", "Loyer", 650], [40, "Fournisseur Démo", "Produits", 265], [28, "Régie Démo", "Loyer", 650], [20, "Assurance Démo", "Assurances", 95], [9, "Boutique Démo", "Matériel", 180]] as const)
    await write("insert", "expenses", { date: addDays(t, -ago), supplier, category, amount });

  const pages = ["/", "/", "/", "/soins", "/skin-scanner", "/skin-scanner", "/rendez-vous", "/contact", "/soins/korean-glass-skin"];
  const refs = ["instagram.com", "instagram.com", "google.com", "", "whatsapp.com"];
  const concerns = ["radiance", "dryness", "pores", "spots", "texture", "blackheads"];
  const now = Date.now();
  for (let d = 59; d >= 0; d--) {
    const v = Math.round(5 + (59 - d) * 0.12 + rnd() * 7);
    for (let i = 0; i < v; i++) {
      const at = new Date(now - d * 864e5 - rnd() * 3e6).toISOString(), visitor = `v${d}-${i}`, device = rnd() < 0.82 ? "Mobile" : "Ordinateur", ref = refs[Math.floor(rnd() * 5)];
      for (let p = 0; p < 1 + rnd() * 2; p++) await write("insert", "events", { at, type: "view", path: pages[Math.floor(rnd() * pages.length)], visitor, device, ref });
      if (rnd() < 0.2) await write("insert", "events", { at, type: "scan", visitor, device, data: { score: 60 + Math.floor(rnd() * 30), concerns: [concerns[Math.floor(rnd() * 6)], concerns[Math.floor(rnd() * 3)]].filter((x, y, z) => z.indexOf(x) === y) } });
      if (rnd() < 0.07) await write("insert", "events", { at, type: "booking", visitor, device });
    }
  }
}
const SOIN: Record<string, string> = { "korean-glass-skin": "Korean Glass Skin", hydraskin: "Hydraskin", biorepeel: "Peeling BioRePeel", microneedling: "Microneedling", nanoneedling: "Nanoneedling", dermaplaning: "Dermaplaning", hydralips: "Hydralips", "drainage-lymphatique": "Drainage lymphatique" };
