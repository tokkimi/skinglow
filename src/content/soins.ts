import type { ModuleId } from "@/lib/skin/engine";
import { PHOTOS } from "./photos";

export type Groupe = "cures" | "complets" | "texture" | "cibles";
export const GROUPES: { id: Groupe; titre: string }[] = [
  { id: "cures", titre: "Les cures" },
  { id: "complets", titre: "Soins complets" },
  { id: "texture", titre: "Texture et renouvellement" },
  { id: "cibles", titre: "Soins ciblés" },
];

/**
 * Les soins de Skin Glow, d'après ses propres fiches. Prix, durée et promotion
 * se règlent dans l'admin. `cible` relie chaque soin aux 13 points du scanner (1 à 3).
 */
export type Soin = {
  id: string;
  nom: string;
  groupe: Groupe;
  image: string;
  /** Point de la photo gardé au centre du cadre. */
  pos: string;
  court: string;
  texte: string;
  /** Comment le soin agit, en quelques phrases. */
  principe: string;
  /** Pour quelles peaux, quelles envies. */
  pour: string;
  etapes: { titre: string; texte: string }[];
  resultats: string[];
  rythme: string;
  apres: string;
  deconseille: string;
  cible: Partial<Record<ModuleId, 1 | 2 | 3>>;
  /** Reporté si la peau est très enflammée ou réactive. */
  intensif?: boolean;
  /** Soin du cuir chevelu, et non de la peau du visage. */
  cheveux?: boolean;
  /** Une cure : le soin répété, et le nombre de séances. Son prix se règle sur ce soin, dans l'admin. */
  cure_de?: { soin: string; seances: number };
  /** Soin proposé par zone : la carte montre le soin, on réserve l'une de ses zones. */
  zones?: string[];
  /** Une zone, et le soin auquel elle appartient. */
  zone_de?: string;
  zone?: string;
};

const LISTE: Omit<Soin, "image" | "pos">[] = [
  {
    id: "korean-glass-skin", nom: "Korean Glass Skin", groupe: "complets",
    court: "Le soin visage complet, pour l’effet peau de verre venu de Corée.",
    texte: "Quatre gestes réunis dans une seule séance pour une peau hydratée, lisse et lumineuse.",
    principe: "Une peau de verre, c’est une peau si bien hydratée qu’elle renvoie la lumière. Pour y arriver, on nettoie, on nourrit, puis on décongestionne : chaque étape prépare la suivante, et les sérums agissent sur une peau prête à les recevoir.",
    pour: "Les teints ternes ou fatigués, les peaux déshydratées, et toutes celles qui veulent un vrai coup d’éclat avant un moment important.",
    etapes: [
      { titre: "Nettoyage profond", texte: "La peau est nettoyée en profondeur, débarrassée de ses cellules mortes et de ce qui encombre les pores." },
      { titre: "Nanoneedling", texte: "Des micro-pointes presque invisibles restent à la surface de la peau, sans la faire saigner. Elles aident les actifs à mieux pénétrer." },
      { titre: "Skin booster", texte: "Un skin booster hydratant prend le relais, pour une peau repulpée et lumineuse." },
      { titre: "Drainage lymphatique", texte: "Un massage doux et rythmé aide à évacuer l’excès de liquide. Les traits paraissent plus reposés." },
    ],
    resultats: ["Une peau plus lisse", "Un teint plus lumineux", "Un teint plus uniforme", "Une peau revitalisée"],
    rythme: "Une séance toutes les 3 semaines environ, au rythme du renouvellement naturel de la peau.",
    deconseille: "Déconseillé en cas d’acné active ouverte, de plaie ou d’infection.",
    apres: "Pas de temps de récupération annoncé : l’éclat se voit dès la sortie. Évitez les produits exfoliants le jour même et protégez votre peau du soleil.",
    cible: { radiance: 3, dryness: 3, texture: 2, pores: 2, blackheads: 2, darkCircles: 1 }, intensif: true,
  },
  {
    id: "hydraskin", nom: "Hydraskin", groupe: "complets",
    court: "Le nettoyage en profondeur, sans temps de récupération.",
    texte: "Un soin complet pour nettoyer, purifier et hydrater la peau, et lui rendre son éclat naturel.",
    principe: "La machine Hydraskin associe l’eau, l’aspiration et les sérums. Elle décolle les cellules mortes, vide les pores de ce qui les encombre, puis réhydrate aussitôt. La peau n’est ni pressée ni irritée comme lors d’un nettoyage classique.",
    pour: "Les pores encombrés, les points noirs, les peaux mixtes à grasses, et celles qui manquent d’eau ou d’éclat.",
    etapes: [
      { titre: "Nettoyer", texte: "Un nettoyage en profondeur, suivi d’une exfoliation douce." },
      { titre: "Extraire", texte: "Les impuretés sont aspirées des pores avec la machine Hydraskin." },
      { titre: "Hydrater", texte: "Des sérums choisis pour votre peau terminent le soin." },
    ],
    resultats: ["Une peau propre", "Des pores désobstrués", "Une peau hydratée", "Un teint plus éclatant"],
    rythme: "Un soin par mois, pour entretenir la peau et préserver son éclat.",
    apres: "Aucun temps de récupération. La peau est nette et confortable, vous reprenez votre journée.",
    deconseille: "Avant la séance, signalez une grossesse, une allergie, une peau lésée ou un traitement en cours.",
    cible: { blackheads: 3, pores: 3, oiliness: 3, dryness: 2, radiance: 2, texture: 1 },
  },
  {
    id: "skin-glow-signature", nom: "Skin Glow Signature", groupe: "complets",
    court: "Hydraskin et nanoneedling, pour une hydratation intense et de l’éclat.",
    texte: "Le soin signature du cabinet : un Hydraskin suivi d’un nanoneedling, pour hydrater intensément la peau et réveiller l’éclat du visage.",
    principe: "Une peau propre absorbe mieux. Le nettoyage en profondeur retire d’abord ce qui fait barrière, puis le nanoneedling ouvre de minuscules passages en surface. Les actifs hydratants travaillent là où la peau en a besoin.",
    pour: "Les peaux déshydratées, les teints ternes, les grains de peau irréguliers et les pores visibles, quand un nettoyage seul ne suffit plus.",
    etapes: [
      { titre: "Hydraskin", texte: "La peau est nettoyée en profondeur, débarrassée de ses impuretés et hydratée." },
      { titre: "Nanoneedling", texte: "Des micro-pointes presque invisibles restent à la surface de la peau, sans la faire saigner. Les actifs hydratants pénètrent mieux." },
    ],
    resultats: ["Une hydratation intense", "Un visage plus éclatant", "Une peau nette", "Un grain de peau plus lisse"],
    deconseille: "Déconseillé en cas d’acné active ouverte, de plaie ou d’infection.",
    rythme: "Le rythme se décide ensemble, selon votre peau et ce que vous recherchez.",
    apres: "Les gestes à adopter chez vous sont expliqués en cabine. La protection solaire reste votre meilleure alliée.",
    cible: { dryness: 3, texture: 2, pores: 2, radiance: 2, blackheads: 2 }, intensif: true,
  },
  {
    id: "microneedling", nom: "Microneedling", groupe: "texture",
    court: "Pour les cicatrices, les rides marquées et la perte de fermeté.",
    texte: "De fines aiguilles stériles créent des micro-perforations contrôlées. Elles réveillent la réparation naturelle de la peau et sa production de collagène et d’élastine.",
    principe: "La peau sait se réparer. En créant des micro-perforations très fines et maîtrisées, on lance ce processus : elle fabrique du collagène et de l’élastine neufs. Le changement est progressif et se construit au fil des séances.",
    pour: "Les cicatrices d’acné en creux, les rides marquées, les irrégularités de texture, les pores dilatés et la perte de fermeté.",
    etapes: [
      { titre: "Choisir le sérum", texte: "PDRN pour une peau déshydratée qui tiraille, exosomes pour un teint terne ou un grain irrégulier." },
      { titre: "Stimuler", texte: "Les micro-aiguilles agissent à une profondeur précise, choisie pour votre peau. Le soin se pratique seul." },
      { titre: "Protéger", texte: "Pendant quelques jours, évitez soleil, sauna, piscine et produits exfoliants. Une protection SPF 30 ou plus est indispensable." },
    ],
    resultats: ["Des cicatrices atténuées", "Des rides atténuées", "Un grain de peau affiné", "Une peau plus ferme"],
    rythme: "En cure de plusieurs séances. L’intervalle est fixé ensemble, selon la réaction de votre peau.",
    apres: "Rougeurs et sensibilité possibles pendant quelques jours.",
    deconseille: "Déconseillé en cas de grossesse, d’acné active, d’infection ou de traitement à l’isotrétinoïne.",
    cible: { acneScars: 3, wrinkles: 3, texture: 3, pores: 2 }, intensif: true,
  },
  {
    id: "nanoneedling", nom: "Nanoneedling", groupe: "texture",
    court: "L’éclat immédiat, en surface et sans temps de récupération.",
    texte: "Un soin non invasif qui agit en surface pour révéler l’éclat, l’hydratation et la texture de la peau.",
    principe: "Contrairement au microneedling, les pointes restent à la surface et ne font pas saigner. Elles ouvrent des canaux invisibles qui laissent mieux passer les sérums. C’est un soin d’éclat, doux et rapide à apprécier.",
    pour: "Les teints ternes, les peaux qui manquent d’hydratation ou d’uniformité, et celles qui veulent un résultat visible sans rougeurs durables.",
    etapes: [
      { titre: "Ouvrir la voie", texte: "De minuscules canaux sont créés à la surface de la peau, sans saignement." },
      { titre: "Nourrir", texte: "Les actifs pénètrent mieux. L’éclat se voit dès la séance et s’affine avec le temps." },
    ],
    resultats: ["De l’éclat", "Une peau hydratée", "Un grain de peau plus lisse", "Un teint plus uniforme"],
    rythme: "Un soin par mois, seul ou associé à l’Hydraskin.",
    deconseille: "Déconseillé en cas d’acné active ouverte, de plaie ou d’infection.",
    apres: "Aucun temps de récupération. L’éclat se voit dès la séance et continue de s’affiner.",
    cible: { radiance: 3, dryness: 2, texture: 2, spots: 1, wrinkles: 1 }, intensif: true,
  },
  {
    id: "biorepeel", nom: "Peeling BioRePeel", groupe: "texture",
    court: "Le peeling biphasique, pour les taches et les imperfections.",
    texte: "Un peeling à base d’acide trichloracétique, associé aux acides lactobionique, salicylique, tartrique et citrique. Il exfolie en douceur et stimule le renouvellement cellulaire, en toute saison.",
    principe: "Le produit a deux phases : l’une exfolie pour révéler une peau plus nette, l’autre nourrit et soutient son renouvellement. La peau se régénère sans l’éviction sociale d’un peeling classique.",
    pour: "Les taches et l’hyperpigmentation, l’acné et ses marques, les pores dilatés, le teint terne et les premiers signes de l’âge.",
    etapes: [
      { titre: "Lire la peau", texte: "On regarde ensemble vos taches, vos marques et vos imperfections avant de commencer." },
      { titre: "Appliquer", texte: "Le peeling pose quelques minutes, sous surveillance." },
      { titre: "Protéger", texte: "Une crème solaire à indice élevé est indispensable, tous les jours." },
    ],
    resultats: ["Des taches atténuées", "Un teint plus uniforme", "Une peau plus lumineuse"],
    rythme: "En cure de 3 séances. L’intervalle est fixé ensemble, selon la réaction de votre peau.",
    apres: "La peau peut rester légèrement rosée quelques heures.",
    deconseille: "Déconseillé en cas de grossesse, d’allaitement, d’infection ou de traitement à l’isotrétinoïne.",
    cible: { spots: 3, acne: 3, acneScars: 2, texture: 2, pores: 2, radiance: 2, wrinkles: 1, oiliness: 1 }, intensif: true,
  },
  {
    id: "dermaplaning", nom: "Dermaplaning", groupe: "texture",
    court: "L’exfoliation à la lame, pour une peau lisse au toucher.",
    texte: "Une lame stérile à usage unique effleure la surface de la peau pour retirer les cellules mortes et le duvet. Il repousse à l’identique, sans devenir plus épais.",
    principe: "Le duvet et les cellules mortes retiennent la lumière et freinent vos soins. La lame les retire en un passage délicat, sans produit chimique. Le teint paraît aussitôt plus net et les crèmes pénètrent mieux.",
    pour: "Les peaux au toucher rugueux, les teints ternes, le duvet du visage, et celles qui veulent un maquillage plus lisse.",
    etapes: [
      { titre: "Lisser", texte: "Cellules mortes et duvet sont retirés en douceur." },
      { titre: "Hydrater", texte: "Les soins appliqués ensuite pénètrent mieux, et le maquillage tient mieux." },
    ],
    resultats: ["Une peau lisse au toucher", "Un teint plus éclatant", "Un maquillage qui tient mieux", "Des soins mieux absorbés"],
    rythme: "Un soin toutes les 3 à 4 semaines, seul ou en complément d’un autre soin.",
    deconseille: "Déconseillé en cas d’acné active.",
    apres: "La peau est immédiatement douce. Protégez-la du soleil et laissez les produits exfoliants de côté quelques jours.",
    cible: { texture: 3, radiance: 2 }, intensif: true,
  },
  {
    id: "microkystes", nom: "Hydraskin Expert", groupe: "complets",
    court: "Le soin Hydraskin complet et l’extraction ciblée des microkystes.",
    texte: "Un soin nettoyant en profondeur qui associe le protocole Hydraskin complet à une extraction minutieuse et ciblée des microkystes, pour une peau plus lisse, désincrustée et un grain de peau affiné.",
    principe: "Un microkyste est un pore bouché dont le contenu reste enfermé sous la peau : il ne part pas en frottant. L’Hydraskin nettoie et prépare la peau, puis chaque microkyste est ouvert et vidé un par un, sans abîmer le tissu autour.",
    pour: "Les petites bosses blanches ou couleur peau, sur le front, les joues ou le menton, qui ne ressemblent pas à des boutons, et les pores encombrés.",
    etapes: [
      { titre: "Hydraskin", texte: "Le protocole complet : la peau est nettoyée, exfoliée et hydratée." },
      { titre: "Ouvrir", texte: "Une petite ouverture est faite à la surface de la peau avec une micro-aiguille stérile à usage unique." },
      { titre: "Extraire", texte: "Le contenu de chaque microkyste est retiré avec précision." },
    ],
    resultats: ["Une peau plus lisse", "Une peau désincrustée", "Un grain de peau affiné"],
    rythme: "Le nombre de séances dépend du nombre de microkystes. On en parle après avoir regardé votre peau.",
    apres: "De petites rougeurs sont possibles aux endroits traités. Ne touchez pas la zone et suivez les consignes données en cabine.",
    deconseille: "Avant la séance, signalez une grossesse, une allergie, une peau lésée ou un traitement en cours.",
    cible: { blackheads: 2, texture: 1, pores: 1 }, intensif: true,
  },
  {
    id: "drainage-lymphatique", nom: "Drainage lymphatique", groupe: "cibles",
    court: "Le massage qui décongestionne le visage et défroisse les traits.",
    texte: "Une technique manuelle douce, aux mouvements lents et rythmés, qui suit le sens de la circulation lymphatique.",
    principe: "La lymphe circule lentement et stagne facilement sous les yeux et le long de la mâchoire. En suivant son trajet par des pressions légères, le massage l’aide à repartir. Le visage dégonfle et le teint s’éclaire.",
    pour: "Les visages gonflés au réveil, les traits tirés, les cernes, et toutes celles qui ont besoin d’un vrai moment de détente.",
    etapes: [
      { titre: "Relancer", texte: "Le massage aide à évacuer l’excès de liquide et à décongestionner les tissus." },
      { titre: "Associer", texte: "Il se combine à l’Hydraskin, au nanoneedling ou au soin Skin Glow Signature." },
    ],
    resultats: ["Un visage plus frais", "Des traits reposés", "Un teint lumineux", "Une sensation de légèreté"],
    rythme: "Le rythme se décide ensemble, selon votre peau et ce que vous recherchez.",
    apres: "Aucun temps de récupération. Vous repartez avec une sensation de légèreté.",
    deconseille: "Avant la séance, signalez une infection, un problème de circulation ou de cœur, une grossesse ou un traitement en cours.",
    cible: { darkCircles: 3, radiance: 2, sensitivity: 1 },
  },
  {
    id: "hydralips", nom: "Hydralips", groupe: "cibles",
    court: "Le soin des lèvres, avec une teinte légère qui s’estompe.",
    texte: "Un soin complet qui nettoie, hydrate et sublime les lèvres.",
    principe: "La peau des lèvres est fine et ne produit presque pas de sébum : elle se dessèche vite. On la nettoie en douceur, on y fait pénétrer de l’acide hyaluronique, puis on dépose une teinte légère. Le volume reste le vôtre, simplement plus frais.",
    pour: "Les lèvres sèches, gercées ou ternes, avant un événement ou au cœur de l’hiver.",
    etapes: [
      { titre: "Nettoyer", texte: "Cellules mortes et résidus de maquillage sont éliminés." },
      { titre: "Hydrater", texte: "Le nanoneedling aide les sérums à l’acide hyaluronique à mieux pénétrer." },
      { titre: "Colorer", texte: "Une teinte naturelle est déposée. Elle s’estompe au fil des heures." },
    ],
    resultats: ["Des lèvres plus douces", "Des lèvres plus lisses", "Une hydratation durable", "Une teinte naturelle"],
    rythme: "Le rythme se décide ensemble, selon votre peau et ce que vous recherchez.",
    apres: "La teinte s’estompe d’elle-même au fil des heures. Gardez un baume hydratant à portée de main.",
    deconseille: "À reporter en cas de bouton de fièvre, de plaie ou d’infection sur les lèvres.",
    cible: {},
  },
  {
    id: "peeling-corps", nom: "Skin Glow Body Peel", groupe: "cibles",
    court: "Le peeling du corps : aisselles, maillot externe, dos.",
    texte: "Un peeling corporel avancé qui cible l’hyperpigmentation, les taches brunes, les marques d’acné, les marques liées aux poils incarnés et les irrégularités de la peau. Il favorise le renouvellement cellulaire, pour retrouver progressivement une peau plus lisse, lumineuse et uniforme.",
    principe: "Les frottements, l’épilation, l’acné ou les variations hormonales marquent certaines zones du corps. Le peeling accélère le renouvellement de la peau à cet endroit précis, pour laisser place à une peau plus homogène.",
    pour: "Les aisselles, le maillot externe et le dos, quand ils sont tachés, marqués ou irréguliers. Les autres zones du corps se font sur devis.",
    etapes: [
      { titre: "Définir la zone", texte: "Aisselles, maillot externe, dos ou autre zone : le protocole s’adapte à la zone et à votre peau." },
      { titre: "Protéger", texte: "Les précautions à suivre après la séance vous sont expliquées en cabine." },
    ],
    resultats: ["Une peau plus lisse", "Une peau plus lumineuse", "Une couleur plus uniforme sur la zone traitée"],
    rythme: "À la séance ou en cure de 3 séances. L’intervalle est fixé ensemble, selon la zone et votre peau.",
    apres: "Une rougeur passagère est possible. Évitez l’épilation, le déodorant parfumé et le soleil sur la zone, selon les consignes données en cabine.",
    deconseille: "Déconseillé en cas de grossesse, d’allaitement, d’infection, de peau lésée ou de traitement à l’isotrétinoïne.",
    cible: {},
  },
  {
    id: "skin-glow-hair-restore", nom: "Skin Glow Hair Restore", groupe: "cibles", cheveux: true,
    court: "Le soin du cuir chevelu, pour la chute et la perte de densité.",
    texte: "Un soin capillaire avancé pour les personnes qui souffrent d’alopécie ou de chute de cheveux, ou qui souhaitent améliorer leur densité. Il associe le microneedling du cuir chevelu à des actifs à base d’exosomes, pour stimuler les follicules et favoriser la repousse. Les résultats varient selon la cause de la chute.",
    principe: "Le cheveu naît dans un follicule, sous la surface du cuir chevelu. De très fines aiguilles stimulent cette zone de façon contrôlée, et les actifs à base d’exosomes sont appliqués sur le cuir chevelu ainsi préparé, pour créer un terrain plus favorable à la repousse. Le changement est progressif et se construit au fil des séances.",
    pour: "Les cheveux qui s’affinent ou tombent, les zones clairsemées et l’alopécie.",
    etapes: [
      { titre: "Observer", texte: "On regarde ensemble votre cuir chevelu, les zones à travailler et l’histoire de votre chute de cheveux." },
      { titre: "Stimuler", texte: "Les micro-aiguilles sont passées sur les zones choisies, avec des actifs à base d’exosomes." },
      { titre: "Suivre", texte: "L’évolution est observée d’une séance à l’autre, et la cure s’adapte." },
    ],
    resultats: ["Un cuir chevelu stimulé", "Une repousse favorisée", "Une meilleure densité capillaire"],
    rythme: "À la séance ou en cure de 3 séances. L’intervalle est fixé ensemble, selon votre cuir chevelu. Comptez environ 45 minutes par séance, selon l’étendue de la zone.",
    apres: "Une rougeur et une sensibilité passagères sont possibles. Les gestes à suivre pour le lavage, le soleil et le sport vous sont expliqués en cabine.",
    deconseille: "Déconseillé en cas de plaie, d’infection ou d’inflammation du cuir chevelu. Signalez une grossesse ou un traitement en cours. Une chute soudaine ou par plaques mérite d’abord l’avis d’un médecin.",
    cible: {}, intensif: true,
  },
];

const trouve = (id: string) => LISTE.find((s) => s.id === id)!;
const cure = (id: string, x: Pick<Soin, "nom" | "court" | "texte" | "principe" | "etapes">): Omit<Soin, "image" | "pos"> => ({
  ...trouve(id), ...x, id: `cure-${id}`, groupe: "cures", cure_de: { soin: id, seances: 3 }, cible: {}, intensif: true,
  rythme: `3 séances. L’intervalle est fixé ensemble, selon la réaction de votre ${trouve(id).cheveux ? "cuir chevelu" : "peau"}.`,
});
LISTE.unshift(
  cure("microneedling", {
    nom: "Cure Microneedling", court: "3 séances pour les cicatrices d’acné, les rides et la texture.",
    texte: "Une cure de 3 séances qui vise à améliorer progressivement l’apparence des cicatrices d’acné, des rides et des irrégularités de la peau.",
    principe: "La peau fabrique son collagène lentement. Chaque séance relance ce travail là où la précédente l’a laissé : c’est la répétition qui fait la différence sur les cicatrices et les rides installées.",
    etapes: [
      { titre: "Première séance", texte: "On regarde votre peau ensemble, on choisit le sérum adapté et on réalise le premier microneedling." },
      { titre: "Deuxième séance", texte: "La peau a eu le temps de se renouveler. Le soin s’ajuste à la façon dont elle a réagi." },
      { titre: "Troisième séance", texte: "On consolide le travail des deux premières et on fait le point sur le chemin parcouru." },
    ],
  }),
  cure("biorepeel", {
    nom: "Cure BioRePeel", court: "3 séances pour un teint uniforme et une peau éclatante.",
    texte: "Une cure de 3 séances qui favorise le renouvellement cutané, l’uniformité du teint et l’éclat de la peau.",
    principe: "Une tache ou une marque ne s’efface pas en une fois. Chaque peeling accompagne un nouveau cycle de renouvellement de la peau, et le teint s’unifie de séance en séance.",
    etapes: [
      { titre: "Première séance", texte: "On regarde ensemble vos taches, vos marques et vos imperfections, puis on réalise le premier peeling." },
      { titre: "Deuxième séance", texte: "Le peeling est adapté à la réaction de votre peau." },
      { titre: "Troisième séance", texte: "On termine le travail sur l’uniformité et l’éclat, et on fait le point ensemble." },
    ],
  }),
  cure("skin-glow-hair-restore", {
    nom: "Cure Hair Restore", court: "3 séances pour la chute de cheveux et la perte de densité.",
    texte: "Une cure de 3 séances pour les personnes qui souffrent d’alopécie ou de chute de cheveux, ou qui souhaitent améliorer leur densité. Elle associe le microneedling du cuir chevelu à des actifs à base d’exosomes. Les résultats varient selon la cause de la chute.",
    principe: "Un cheveu pousse lentement. Les séances se relaient pour stimuler les follicules et accompagner la repousse, en suivant l’évolution de votre densité.",
    etapes: [
      { titre: "Première séance", texte: "On regarde ensemble votre cuir chevelu et les zones à travailler, puis on réalise le premier soin." },
      { titre: "Deuxième séance", texte: "On observe l’évolution et le soin s’adapte aux zones qui en ont besoin." },
      { titre: "Troisième séance", texte: "On termine la cure et on fait le point sur la densité." },
    ],
  }),
  cure("peeling-corps", {
    nom: "Cure Body Peel", court: "3 séances pour les taches et les marques du corps.",
    texte: "Une cure de 3 séances pour les taches brunes, les marques d’acné et les marques liées aux poils incarnés, sur la zone de votre choix.",
    principe: "Une zone foncée s’est installée avec le temps, et elle s’atténue de la même façon : chaque peeling accompagne un nouveau cycle de renouvellement de la peau.",
    etapes: [
      { titre: "Première séance", texte: "On regarde la zone ensemble, on vous explique les précautions et on réalise le premier peeling." },
      { titre: "Deuxième séance", texte: "Le peeling est adapté à la réaction de votre peau." },
      { titre: "Troisième séance", texte: "On termine le travail sur l’uniformité et on fait le point ensemble." },
    ],
  }),
);
/** Les zones d'un soin du corps : chacune a son prix à la séance et en cure. */
const ZONES: Record<string, [id: string, nom: string][]> = { "peeling-corps": [["aisselles", "Aisselles"], ["maillot", "Maillot externe"], ["dos", "Dos"]] };

/** Le microneedling, seul ou en cure, ne se combine à aucun autre soin le même jour. */
export const seSuffit = (ids: string[]) => ids.length > 1 && ids.some((id) => id === "microneedling" || id === "cure-microneedling");

export const SOINS: Soin[] = LISTE.flatMap((s): Soin[] => {
  const p = PHOTOS[s.id as keyof typeof PHOTOS], base: Soin = { ...s, image: p.src, pos: p.pos }, zones = ZONES[s.cure_de?.soin ?? s.id];
  if (!zones) return [base];
  return [{ ...base, zones: zones.map(([z]) => `${s.id}-${z}`) }, ...zones.map(([z, nom]) => ({
    ...base, id: `${s.id}-${z}`, nom: `${s.cure_de ? s.nom : "Body Peel"} ${nom.toLowerCase()}`, zone_de: s.id, zone: nom,
    ...(s.cure_de && { cure_de: { ...s.cure_de, soin: `${s.cure_de.soin}-${z}` } }),
  }))];
});

/** Ce que montre la carte : un soin par zones n'y figure qu'une fois. */
export const carte = <T extends Soin>(l: T[]) => l.filter((s) => !s.zone_de);
/** Ce qui se réserve : une zone précise, jamais le soin « toutes zones ». */
export const reservables = <T extends Soin>(l: T[]) => l.filter((s) => !s.zones);
/** Ajoute ou retire un soin d'une sélection. Une cure remplace la séance seule, et inversement. */
export function bascule(ids: string[], x: string, l: Soin[]) {
  if (ids.includes(x)) return ids.filter((y) => y !== x);
  const base = l.find((s) => s.id === x)?.cure_de?.soin;
  return [...ids.filter((y) => y !== base && l.find((s) => s.id === y)?.cure_de?.soin !== x), x];
}

/** La cure créée d'office quand un prix de cure est réglé sur un soin qui n'a pas la sienne. */
export const cureDe = (s: Soin): Soin => ({
  ...s, id: `cure-${s.id}`, nom: `Cure ${s.nom}`, groupe: "cures", cure_de: { soin: s.id, seances: 3 }, cible: {},
  court: `${s.nom} en 3 séances, pour un résultat qui s’installe.`, texte: `Une cure de 3 séances. ${s.texte}`,
  rythme: "3 séances. L’intervalle est fixé ensemble, selon la réaction de votre peau.",
  etapes: [
    { titre: "Première séance", texte: "On regarde votre peau ensemble et on réalise le premier soin." },
    { titre: "Deuxième séance", texte: "Le soin s’ajuste à la façon dont votre peau a réagi." },
    { titre: "Troisième séance", texte: "On termine la cure et on fait le point ensemble." },
  ],
});

// Les noms des prestations ajoutées dans l'admin, connus dès que la carte a été lue.
const NOMS = new Map(SOINS.map((s) => [s.id, s.nom]));
export const inscrire = (l: { id: string; nom: string }[]) => l.forEach((s) => NOMS.set(s.id, s.nom));
export const connu = (id: string) => NOMS.has(id);
export const noms = (ids: string[]) => ids.map((id) => NOMS.get(id) ?? (id.startsWith("cure-") && NOMS.has(id.slice(5)) ? `Cure ${NOMS.get(id.slice(5))}` : id)).join(", ");
