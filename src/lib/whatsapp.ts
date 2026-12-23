import "server-only";
/** Envoi automatique par l'API WhatsApp Business de Meta, avec un modèle approuvé. */
export const canWhatsapp = () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_TEMPLATE);

/** Modèle attendu : {{1}} prénom, {{2}} date, {{3}} heure, {{4}} soin. */
export async function sendWhatsapp(phone: string, params: string[]) {
  const res = await fetch(`https://graph.facebook.com/v23.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: phone, type: "template", template: { name: process.env.WHATSAPP_TEMPLATE, language: { code: "fr" }, components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] } }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`whatsapp ${res.status}`);
}
