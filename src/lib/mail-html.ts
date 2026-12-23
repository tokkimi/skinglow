import "server-only";

export type Ligne = [string, string];
export type Facture = { lignes: { label: string; qty: number; price: number }[]; pied: Ligne[] };
type Cabinet = { site: string; address: string; phone: string; instagram: string };

const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  // Ni numéro de téléphone coupé, ni deux-points seul en début de ligne.
  .replace(/\+\d[\d ]{7,}\d/g, (t) => t.replace(/ /g, "&nbsp;")).replace(/ ([:;?!])/g, "&nbsp;$1");
const T = "font-family:Georgia,'Times New Roman',serif;font-weight:400;color:#2a1a10;", S = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;", P = `${S}margin:0 0 16px;font-size:15px;line-height:1.65;color:#453d37;`;
const bouton = (url: string, label: string) => `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:10px auto 26px"><tr><td align="center" bgcolor="#ffffff" style="border-radius:99px;border:1px solid #e4e0da;box-shadow:0 6px 16px rgba(104,86,68,.18)"><a href="${esc(url)}" style="${S}display:inline-block;padding:15px 30px;font-size:14px;color:#45220f;text-decoration:none;border-radius:99px">${esc(label)}</a></td></tr></table>`;

/** Le texte relu à l'écran, mis en page aux couleurs du cabinet. Un paragraphe qui finit par un lien devient un bouton. */
export function mailHtml(titre: string, texte: string, cab: Cabinet, { details, facture, reponse }: { details?: Ligne[]; facture?: Facture; reponse: boolean }) {
  const corps = texte.trim().split(/\n{2,}/).map((p) => {
    const m = p.match(/^([\s\S]*?)\s*:?\s*(https:\/\/\S+)$/);
    if (m) {
      const label = /accepter/i.test(m[1]) ? "Répondre à la proposition" : /annuler/i.test(m[1]) ? "Gérer mon rendez-vous" : m[1];
      return `${/accepter/i.test(m[1]) ? `<p style="${P}text-align:center">${esc(m[1])}</p>` : ""}${bouton(m[2], label)}`;
    }
    return `<p style="${P}">${esc(p).replace(/\n/g, "<br>")}</p>`;
  });
  const bloc = details?.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 24px;border-top:1px solid #e4e0da">${details.map(([k, v]) => `<tr><td style="${S}padding:12px 12px 12px 0;border-bottom:1px solid #e4e0da;font-size:13px;color:#6d645c;white-space:nowrap;vertical-align:top">${esc(k)}</td><td align="right" style="${S}padding:12px 0;border-bottom:1px solid #e4e0da;font-size:14px;color:#15110e">${esc(v)}</td></tr>`).join("")}</table>` : "";
  const f = facture ? `<table width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 24px;border-top:1px solid #cbc4bb">${facture.lignes.map((l) => `<tr><td style="${S}padding:13px 10px 13px 0;border-bottom:1px solid #e4e0da;font-size:14px;color:#15110e">${esc(l.label)}${l.qty !== 1 ? `<br><span style="font-size:13px;color:#6d645c">${l.qty} × ${l.price.toFixed(2)}</span>` : ""}</td><td align="right" style="${S}padding:13px 0;border-bottom:1px solid #e4e0da;font-size:14px;color:#15110e;white-space:nowrap;vertical-align:top">${(l.qty * l.price).toFixed(2)}</td></tr>`).join("")}${facture.pied.map(([k, v], i) => `<tr><td style="${i ? S : T}padding:${i ? "4px" : "16px"} 0 0;font-size:${i ? 13 : 18}px;${i ? "color:#6d645c" : ""}">${esc(k)}</td><td align="right" style="${i ? S : T}padding:${i ? "4px" : "16px"} 0 0;font-size:${i ? 13 : 18}px;white-space:nowrap;${i ? "color:#6d645c" : ""}">${esc(v)}</td></tr>`).join("")}</table>` : "";
  // Le détail se place juste après le bonjour.
  const [bonjour, ...suite] = corps;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(titre)}</title></head>
<body style="margin:0;padding:0;background:#efebe5"><div style="display:none;max-height:0;overflow:hidden">${esc(texte.replace(/https:\/\/\S+/g, "").replace(/\s+/g, " ").slice(0, 110))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#efebe5"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f7f6f4" style="max-width:560px;border-radius:26px"><tr><td style="padding:36px 30px 14px">
<a href="${cab.site}" style="display:block;text-align:center"><img src="${cab.site}/mail-logo.png" width="170" alt="Skin Glow Geneva" style="display:inline-block;width:170px;height:auto;border:0;${T}font-size:22px"></a>
<h1 style="${T}margin:28px 0 24px;font-size:25px;line-height:1.3;text-align:center">${esc(titre)}</h1>
${bonjour ?? ""}${bloc}${f}${suite.join("\n")}
</td></tr><tr><td align="center" style="padding:20px 30px 32px;border-top:1px solid #e4e0da;${S}font-size:12px;line-height:1.8;color:#6d645c">
${esc(cab.address)}<br><a href="tel:${esc(cab.phone.replace(/\s/g, ""))}" style="color:#6d645c;text-decoration:none">${esc(cab.phone)}</a><br>
<a href="${cab.site}" style="color:#45220f">${cab.site.replace("https://", "")}</a> &nbsp; <a href="https://www.instagram.com/${esc(cab.instagram)}/" style="color:#45220f">Instagram</a>
${reponse ? "" : `<br><span style="color:#857b72">Cette adresse n’est pas relevée. Pour nous répondre&nbsp;: ${esc(cab.phone)}, appel ou WhatsApp.</span>`}
</td></tr></table></td></tr></table></body></html>`;
}
