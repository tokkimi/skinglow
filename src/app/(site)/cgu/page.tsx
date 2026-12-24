import { Legal } from "@/components/site/legal";
export const metadata = { title: "Conditions d’utilisation", description: "Conditions d’utilisation du site Skin Glow Geneva et de son Skin Scanner.", alternates: { canonical: "/cgu" } };
export default function P() {
  return <Legal title="Conditions d’utilisation" sections={[
    ["Le site", "Ce site présente les soins de Skin Glow Geneva, permet de demander un rendez-vous et propose un outil d’analyse visuelle de la peau, le Skin Scanner. Son accès est gratuit."],
    ["Le Skin Scanner", <div key="s"><p>Le Skin Scanner observe une photo à l’aide d’une intelligence artificielle et décrit ce qui est visible à la surface de la peau. Il peut se tromper, notamment selon la lumière, le maquillage ou la qualité de l’image.</p><p>Il donne une orientation cosmétique. Il ne pose aucun diagnostic, ne détecte pas de maladie et ne remplace pas un médecin. Si un point de votre peau vous inquiète, consultez un dermatologue.</p><p>Utilisez uniquement une photo de vous. Les mineurs doivent avoir l’accord d’un parent.</p></div>],
    ["Bon usage", "Il est interdit de perturber le fonctionnement du site, d’automatiser les analyses ou d’envoyer une demande de rendez-vous au nom d’une autre personne sans son accord."],
    ["Disponibilité", "Le site peut être interrompu pour maintenance ou évoluer sans préavis. Les informations sont tenues à jour avec soin, mais seule la confirmation du rendez-vous fait foi."],
    ["Droit applicable", "Ces conditions sont soumises au droit suisse."],
  ]} />;
}
