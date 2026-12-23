import { Legal } from "@/components/site/legal";
import { address, publicData } from "@/lib/settings";
export const revalidate = 600;
export const metadata = { title: "Confidentialité" };
export default async function P() {
  const { settings: s } = await publicData();
  return <Legal title="Confidentialité" sections={[
    ["Qui est responsable de vos données", `${s.legal_name || "Skin Glow Geneva"}, ${address(s)}, Suisse. Pour toute question : ${s.email || s.phone}.`],
    ["Prise de rendez-vous", "Nous conservons votre nom, votre e-mail, votre téléphone, les soins demandés et le message que vous écrivez. Ces données servent à organiser votre rendez-vous, à vous le rappeler et à tenir la comptabilité du cabinet. Seul le cabinet y accède, avec le prestataire technique qui entretient le site."],
    ["Espace client", "Si vous créez un compte, nous conservons votre nom, votre e-mail, votre téléphone, vos préférences de rappel, votre wishlist et votre panier. Votre mot de passe n’est jamais conservé en clair. Vous pouvez supprimer votre compte depuis votre profil : le cabinet garde alors seulement la fiche liée à vos rendez-vous."],
    ["Skin Scanner", <div key="s"><p>Avec votre accord, votre photo est transmise au service d’analyse, exploité par BeautyTech Studio, puis au fournisseur d’intelligence artificielle Anthropic, aux États-Unis, le temps de la réponse. Le site ne l’enregistre ni dans une base, ni sur un disque, ni dans ses journaux.</p><p>Le repérage de votre visage se fait sur votre appareil. Le résultat reste dans votre navigateur et n’est joint à une demande de rendez-vous que si vous cochez la case prévue. Le site garde une statistique anonyme : un score global et les thèmes observés, sans lien avec vous.</p></div>],
    ["Mesure de fréquentation", "Le site compte ses visites sans cookie publicitaire ni outil tiers. Une empreinte technique, différente chaque jour, évite de compter deux fois la même visite. Elle ne permet pas de vous identifier."],
    ["Stockage sur votre appareil", "Si vous lancez un scan, votre navigateur en garde les thèmes jusqu’à la fermeture de l’onglet. Il garde aussi votre choix sur les cookies. Sans connexion, votre wishlist et votre panier restent uniquement sur votre appareil et s’effacent après une heure sans activité. Un cookie de connexion n’est déposé que si vous ouvrez votre espace client, ou pour l’administration."],
    ["Vidéos", "Certains plans de la vidéo d’accueil viennent de Pexels, qui reçoit alors votre adresse IP. Les rituels en vidéo sont lus depuis Instagram, seulement quand vous les lancez : Instagram peut alors déposer ses propres cookies. Si vous les refusez, la vidéo s’ouvre sur Instagram. Vous pouvez changer d’avis à tout moment avec le lien Cookies, en bas de page."],
    ["Plan du cabinet", "Afficher le plan sur la page Contact transmet votre adresse IP à OpenStreetMap, qui fournit les fonds de carte."],
    ["Prestataires", "Vercel héberge le site et Supabase la base de données, située en Suisse. Resend peut être utilisé pour l’envoi des e-mails, WhatsApp (Meta) pour les messages si vous choisissez ce canal, et Google Agenda pour l’agenda du cabinet, qui contient alors votre nom, vos coordonnées, le soin et l’horaire. Certains de ces prestataires sont établis aux États-Unis et s’engagent contractuellement sur la protection des données."],
    ["Durée", "Les fiches clientes sont effacées sur demande, ou lorsqu’elles ne sont plus utiles au suivi. Les pièces comptables sont conservées dix ans, comme la loi suisse l’exige."],
    ["Vos droits", "Vous pouvez demander à consulter, corriger ou effacer vos données, ou vous opposer à leur utilisation, dans les limites de la loi suisse sur la protection des données. Vous pouvez aussi vous adresser au Préposé fédéral à la protection des données et à la transparence."],
  ]} />;
}
