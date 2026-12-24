import { Legal } from "@/components/site/legal";
import { publicData } from "@/lib/settings";
export const revalidate = 600;
export const metadata = { title: "Conditions générales de vente", description: "Conditions générales de vente des soins de Skin Glow Geneva : réservation, annulation, paiement et cures.", alternates: { canonical: "/cgv" } };
export default async function P() {
  const { settings: s } = await publicData();
  return <Legal title="Conditions générales de vente" sections={[
    ["Objet", `Ces conditions s’appliquent à tous les soins réservés auprès de ${s.legal_name || "Skin Glow Geneva"}, par le site, par téléphone ou par message. Réserver un soin vaut acceptation de ces conditions.`],
    ["Réservation", "La demande envoyée depuis le site n’est pas encore un rendez-vous. Le rendez-vous est ferme lorsque Skin Glow confirme l’horaire."],
    ["Prix et paiement", `Les prix sont indiqués en francs suisses${s.vat_rate ? ", TVA comprise" : ""}. Le prix applicable est celui annoncé à la confirmation. Le règlement se fait sur place, à la fin de la séance, sauf accord différent. Une promotion vaut pendant la période annoncée et ne se cumule pas avec une autre offre.`],
    ["Annulation et retard", "Merci de prévenir au moins 24 heures à l’avance pour déplacer ou annuler un rendez-vous. En cas d’annulation plus tardive ou d’absence, Skin Glow peut demander une participation aux frais. En cas de retard, le soin peut être raccourci pour respecter le rendez-vous suivant."],
    ["Votre santé", "Avant le soin, signalez toute grossesse, tout allaitement, maladie de peau, allergie, infection, intervention récente ou traitement en cours, en particulier l’isotrétinoïne. Skin Glow peut reporter ou refuser un soin si votre peau ou votre état de santé le demande. Les soins proposés sont esthétiques et ne remplacent pas une consultation médicale."],
    ["Résultats", "Chaque peau réagit différemment. Les résultats décrits sur le site sont ceux recherchés par le soin et ne constituent pas une garantie. Les consignes données après la séance, notamment la protection solaire, font partie du soin."],
    ["Cures", "Le nombre de séances et leur intervalle sont convenus ensemble. Les séances d’une cure sont personnelles."],
    ["Responsabilité", "Skin Glow répond des soins réalisés selon le droit suisse. Sa responsabilité n’est pas engagée si une information de santé utile a été omise ou si les consignes n’ont pas été suivies, dans les limites prévues par la loi."],
    ["Droit applicable", "Le droit suisse s’applique. En cas de désaccord, une solution amiable est recherchée d’abord. À défaut, les tribunaux du canton de Genève sont compétents, sous réserve des fors impératifs prévus par la loi."],
  ]} />;
}
