import { instagram, publicData } from "@/lib/settings";
import { GOOGLE } from "@/content/avis";
import { SITE } from "@/lib/site";
import type { SoinPublic } from "@/lib/settings";

/** Données structurées (schema.org), lues par Google et jamais affichées. Elles ne disent que ce que la page montre déjà. */
function Donnees({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}
const CABINET = `${SITE}/#cabinet`;
const JOURS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export async function DonneesCabinet() {
  const { settings: s, soins } = await publicData();
  const prix = soins.filter((x) => x.visible && x.price != null).map((x) => Number(x.promo ?? x.price)), ouverts = s.hours.flatMap((h, i) => (h ? (h.pause ? [[h.from, h.pause.from], [h.pause.to, h.to]] : [[h.from, h.to]]).map(([opens, closes]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: JOURS[i], opens, closes })) : []));
  return (
    <Donnees data={{ "@graph": [
      {
        "@type": "BeautySalon", "@id": CABINET, name: "Skin Glow Geneva", url: `${SITE}/`, description: "Cabinet privé de soins du visage à Chêne-Bourg, Genève.",
        telephone: s.phone.replace(/\s/g, ""), ...(s.email && { email: s.email }), logo: `${SITE}/icone-skin-glow-512.png`, image: [`${SITE}/photos/cabinet.jpg`, `${SITE}/partage-skin-glow.png`],
        address: { "@type": "PostalAddress", ...(s.street && { streetAddress: s.street }), postalCode: s.zip, addressLocality: s.city, addressRegion: "GE", addressCountry: "CH" },
        geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng }, hasMap: GOOGLE.lire, sameAs: [instagram(s)], areaServed: "Genève", currenciesAccepted: "CHF",
        ...(prix.length && { priceRange: `CHF ${Math.min(...prix)} à ${Math.max(...prix)}` }), ...(ouverts.length && { openingHoursSpecification: ouverts }),
      },
      { "@type": "WebSite", "@id": `${SITE}/#site`, url: `${SITE}/`, name: "Skin Glow Geneva", inLanguage: "fr-CH", publisher: { "@id": CABINET } },
    ] }} />
  );
}

export function DonneesSoin({ s, zones, liste }: { s: SoinPublic; zones: SoinPublic[]; liste: { nom: string; url: string } }) {
  const url = `${SITE}/soins/${s.id}`, montant = (x: SoinPublic) => (x.price == null ? null : Number(x.promo ?? x.price)), tarifs = zones.map(montant).filter((x) => x != null), p = montant(s);
  const offre = tarifs.length ? { "@type": "AggregateOffer", priceCurrency: "CHF", lowPrice: Math.min(...tarifs), highPrice: Math.max(...tarifs), offerCount: tarifs.length, url } : p != null ? { "@type": "Offer", priceCurrency: "CHF", price: p, url } : null;
  return (
    <Donnees data={{ "@graph": [
      { "@type": "Service", "@id": `${url}#soin`, name: s.nom, serviceType: s.nom, description: `${s.court} ${s.texte}`.trim(), url, ...(s.image && { image: new URL(s.image, SITE).href }), provider: { "@id": CABINET, "@type": "BeautySalon", name: "Skin Glow Geneva" }, areaServed: "Genève", ...(offre && { offers: offre }) },
      { "@type": "BreadcrumbList", itemListElement: [["Accueil", `${SITE}/`], [liste.nom, `${SITE}${liste.url}`], [s.nom, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
    ] }} />
  );
}
