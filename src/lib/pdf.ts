import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { fullDay } from "./dates";
import type { Client, Invoice } from "./db";
import type { Settings } from "./settings";

export type Doc = "facture" | "recu";
const hex = (h: string) => rgb(...([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]));
const INK = hex("#15110e"), COCOA = hex("#45220f"), SOFT = hex("#6d645c"), LINE = hex("#e0dbd4"), SAND = hex("#f4f1ec");
const L = 52, R = 543, BAS = 118;
const f2 = (n: number) => { const [i, d] = Math.abs(n).toFixed(2).split("."); return `${n < 0 ? "-" : ""}${i.replace(/\B(?=(\d{3})+$)/g, "’")}.${d}`; };
const lire = (x: string) => readFile(join(process.cwd(), "assets/pdf", x));

/** Facture ou reçu A4 : tout ce qu'une cliente ou une comptable attend, aux couleurs du cabinet. */
export async function invoicePdf(doc: Doc, i: Invoice, c: Client, s: Settings, soinLe?: string | null): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [t, n, b, logo] = await Promise.all([lire("titre.ttf").then((x) => pdf.embedFont(x, { subset: true })), lire("texte.ttf").then((x) => pdf.embedFont(x, { subset: true })), lire("gras.ttf").then((x) => pdf.embedFont(x, { subset: true })), lire("logo.png").then((x) => pdf.embedPng(x))]);
  const recu = doc === "recu", payee = i.status === "payee", titre = recu ? "Reçu de paiement" : "Facture";
  const emetteur = s.legal_name || "Skin Glow Geneva";
  pdf.setTitle(`${titre} ${i.number}`); pdf.setAuthor("Skin Glow Geneva"); pdf.setLanguage("fr-CH");

  let page!: PDFPage, y = 0;
  const pages: PDFPage[] = [];
  const net = (x: string) => x.replace(/[\u00a0\u202f]/g, " ").replace(/[\u0000-\u001f]/g, " ");
  const txt = (x: string, px: number, py: number, o: { f?: PDFFont; s?: number; c?: typeof INK; droite?: boolean } = {}) => { const f = o.f ?? n, z = o.s ?? 9.5, v = net(x); page.drawText(v, { x: o.droite ? px - f.widthOfTextAtSize(v, z) : px, y: py, size: z, font: f, color: o.c ?? INK }); };
  const trait = (py: number, c = LINE, a = L, z = R) => page.drawLine({ start: { x: a, y: py }, end: { x: z, y: py }, thickness: 0.7, color: c });
  const couper = (x: string, w: number, f = n, z = 9.5) => {
    const out: string[] = [];
    for (const para of x.split("\n")) { let l = ""; for (const m of net(para).split(/\s+/)) { const e = l ? `${l} ${m}` : m; if (l && f.widthOfTextAtSize(e, z) > w) { out.push(l); l = m; } else l = e; } out.push(l); }
    return out;
  };
  const panneau = (x: number, haut: number, w: number, h: number, r = 14) => page.drawSvgPath(`M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`, { x, y: haut, color: SAND });
  const feuille = () => { page = pdf.addPage([595.28, 841.89]); pages.push(page); y = 790; };
  const place = (h: number) => { if (y - h < BAS) { feuille(); y -= 10; } };

  feuille();
  const lw = 132, lh = (lw * logo.height) / logo.width;
  page.drawImage(logo, { x: L, y: 794 - lh, width: lw, height: lh });
  txt(titre, R, 768, { f: t, s: 25, c: COCOA, droite: true });
  txt(recu ? `Facture n° ${i.number}` : `N° ${i.number}`, R, 749, { s: 10, c: SOFT, droite: true });

  y = 794 - lh - 44;
  // De qui, à qui.
  const bloc = (x: number, tete: string, nom: string, lignes: string[]) => {
    txt(tete, x, y, { s: 8.5, c: SOFT });
    let k = y - 17;
    for (const l of couper(nom, 225, b, 10.5)) { txt(l, x, k, { f: b, s: 10.5 }); k -= 14; }
    for (const l of lignes.filter(Boolean).flatMap((v) => couper(v, 225))) { txt(l, x, k, { c: SOFT }); k -= 13.5; }
    return k;
  };
  const g = bloc(L, recu ? "Reçu par" : "Émise par", emetteur, [s.legal_name ? "Skin Glow Geneva" : "", s.street, `${s.zip} ${s.city}`, s.phone, s.email, s.ide && `IDE ${s.ide}`]);
  const d = bloc(318, recu ? "Payé par" : "Facturée à", `${c.first_name} ${c.last_name}`.trim() || "Cliente", [c.email, c.phone]);
  y = Math.min(g, d) - 16;

  // Les dates et l'état, dans un panneau sable.
  const infos: [string, string][] = recu
    ? [["Montant réglé", `${f2(Number(i.total))} CHF`], ["Payé le", i.paid_at ? fullDay(i.paid_at) : ""], ["Moyen de paiement", i.method || "Non précisé"], ...(soinLe ? [["Date du soin", soinLe] as [string, string]] : [])]
    : [["Date de facture", fullDay(i.date)], ...(soinLe ? [["Date du soin", soinLe] as [string, string]] : []), payee ? ["Payée le", fullDay(i.paid_at!)] : i.due ? ["À régler avant le", fullDay(i.due)] : ["Échéance", "À réception"], ["Montant", `${f2(Number(i.total))} CHF`]];
  panneau(L, y, R - L, 56);
  const col = (R - L - 40) / infos.length;
  infos.forEach(([k, v], x) => { txt(k, L + 20 + x * col, y - 22, { s: 8.5, c: SOFT }); txt(v, L + 20 + x * col, y - 39, { f: b, s: 11, c: COCOA }); });
  y -= 92;

  // Le détail.
  const tete = () => { txt("Désignation", L, y, { s: 8.5, c: SOFT }); txt("Qté", 372, y, { s: 8.5, c: SOFT, droite: true }); txt("Prix unitaire", 458, y, { s: 8.5, c: SOFT, droite: true }); txt("Total CHF", R, y, { s: 8.5, c: SOFT, droite: true }); y -= 11; trait(y, COCOA); y -= 20; };
  tete();
  for (const l of i.lines) {
    const x = couper(l.label, 280, n, 10.5), h = x.length * 14 + 14;
    if (y - h < BAS) { feuille(); tete(); }
    txt(String(l.qty), 372, y, { droite: true }); txt(f2(l.price), 458, y, { droite: true }); txt(f2(l.qty * l.price), R, y, { droite: true });
    x.forEach((v, k) => txt(v, L, y - k * 14, { s: 10.5 }));
    y -= x.length * 14 - 2; trait(y); y -= 20;
  }
  const tva = Number(i.vat);
  place(110); y -= 4;
  const pied = (k: string, v: string, fort = false) => { txt(k, 330, y, fort ? { f: t, s: 15, c: COCOA } : { c: SOFT }); txt(v, R, y, fort ? { f: t, s: 15, c: COCOA, droite: true } : { c: SOFT, droite: true }); y -= fort ? 24 : 17; };
  if (tva > 0) { pied("Montant hors TVA", f2(Number(i.total) - tva)); pied(`TVA ${Number(i.vat_rate)} %`, f2(tva)); }
  y -= 4; pied(recu ? "Total réglé" : "Total", `${f2(Number(i.total))} CHF`, true);
  if (payee) pied("Reste à payer", "0.00 CHF");

  // Règlement et mentions.
  const mentions: string[] = [];
  if (recu) mentions.push(`${emetteur} confirme avoir reçu ${f2(Number(i.total))} CHF${i.paid_at ? ` le ${fullDay(i.paid_at)}` : ""}${i.method ? `, ${{ TWINT: "par TWINT", Carte: "par carte", "Espèces": "en espèces", Virement: "par virement" }[i.method] ?? i.method}` : ""}.`);
  else if (payee) mentions.push(`Facture payée le ${fullDay(i.paid_at!)}${i.method ? ` (${i.method})` : ""}. Merci.`);
  else if (i.status === "annulee") mentions.push("Facture annulée.");
  else mentions.push(s.iban ? `Règlement par virement en faveur de ${emetteur}\nIBAN ${s.iban}\nMotif : ${i.number}` : "Règlement au cabinet : TWINT, carte ou espèces.");
  if (i.note) mentions.push(i.note);
  if (!(tva > 0)) mentions.push("TVA non facturée.");
  const lignes = mentions.flatMap((m) => [...couper(m, R - L), ""]);
  y -= 14; place(lignes.length * 10 + 10);
  for (const l of lignes) { if (l) txt(l, L, y, { c: SOFT }); y -= l ? 14 : 6; }

  pages.forEach((p, k) => {
    page = p; trait(84);
    txt("Merci de votre confiance.", L, 64, { f: t, s: 11.5, c: COCOA });
    txt([`${s.street}, ${s.zip} ${s.city}`, s.phone].join("   "), L, 47, { s: 8.5, c: SOFT });
    txt("skinglow-geneva.com", R, 47, { s: 8.5, c: SOFT, droite: true });
    if (pages.length > 1) txt(`Page ${k + 1} sur ${pages.length}`, R, 64, { s: 8.5, c: SOFT, droite: true });
  });
  return pdf.save();
}
