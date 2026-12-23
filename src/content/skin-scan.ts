
/**
 * Copy of the face-scan experience (ported from the studio's scanner),
 * in English and French. Kept apart from the site dictionary because it is
 * long, structured per skin parameter and only used by the scanner demo.
 */
const copy = {
  "fr": {
    "title": "Scan visage",
    "subtitle": "Prenez une photo bien éclairée, sans maquillage : le scanner lit votre peau pour vous guider vers les bons soins.",
    "disclaimer": "En quelques secondes, le scan lit votre peau et vous oriente vers les soins et les produits qui lui conviennent le mieux. Votre esthéticienne affine ensuite le protocole avec vous.",
    "captureTitle": "Prendre une photo",
    "captureHint": "Faites face à la caméra en lumière naturelle, sans maquillage ni filtres",
    "captureGuide": "Centrez votre visage dans le cadre",
    "steps": [
      "Détection de la position du visage...",
      "Vérification de l'éclairage et du cadrage...",
      "Préparation de l'analyse..."
    ],
    "retake": "Reprendre la photo",
    "privacyNote": "Votre photo est analysée puis supprimée et n'est pas stockée.",
    "noFaceTitle": "Aucun visage détecté",
    "noFaceText": "Nous n'avons pas trouvé de visage net sur cette photo. Assurez-vous que votre visage remplit le cadre, avec un bon éclairage, face à la caméra.",
    "localizationTitle": "Visage non localisé avec assez de précision",
    "localizationText": "Nous n’affichons jamais un résultat sans repérer les zones sur votre visage. Reprenez la photo de face, dans une lumière uniforme et sans filtre.",
    "lowQualityTitle": "Photo trop peu nette pour être analysée",
    "lowQualityText": "Nous n'avons pas pu analyser votre peau de façon fiable sur cette photo. Reprenez-la en corrigeant :",
    "confidenceLabel": "Confiance",
    "medicalReferralTitle": "Un avis complémentaire recommandé",
    "medicalReferralText": "Un point de votre photo mérite le regard d’un dermatologue : c’est le bon réflexe avant de démarrer vos soins, pour en profiter en toute sérénité.",
    "moduleNotAssessable": "Cette zone n'était pas assez visible sur votre photo, elle n'a donc pas été notée.",
    "notAssessableBadge": "Non évaluable",
    "moduleNotAssessableHint": "Reprenez la photo dans une meilleure lumière, de face et cette zone dégagée pour obtenir un résultat ici.",
    "captureIssues": {
      "lighting": "Éclairage (trop sombre ou trop clair)",
      "blur": "Flou / mise au point",
      "angle": "Angle ou distance du visage",
      "makeupOrFilter": "Maquillage ou filtre",
      "occlusion": "Peau partiellement cachée",
      "resolution": "Image trop peu définie"
    },
    "resultTitle": "Votre bilan peau",
    "resultSubtitle": "Votre peau lue sur 13 points, pour vous guider vers les soins de Skin Glow les plus adaptés.",
    "resultDisclaimer": "Ce bilan est votre point de départ : il repère ce qui se voit sur votre peau pour vous guider vers les bons soins. Lors de votre rendez-vous, on le confirme ensemble et on personnalise votre protocole.",
    "overallScoreLabel": "Score de peau global",
    "skinTypes": {
      "oily": "Peau grasse",
      "dry": "Peau sèche",
      "combination": "Peau mixte",
      "normal": "Peau normale",
      "sensitive": "Peau sensible"
    },
    "summaryGood": "Votre peau semble globalement équilibrée. Continuez votre routine actuelle.",
    "summaryOk": "Quelques zones pourraient bénéficier d'un peu plus d'attention.",
    "summaryAttention": "Plusieurs zones se sont démarquées cette fois. Voici où concentrer vos efforts.",
    "modulesSectionTitle": "Détail complet",
    "causesLabel": "Pourquoi cela arrive",
    "tipsLabel": "Ce qui aide",
    "noConcern": "Rien à signaler ici, continuez comme ça.",
    "severity": {
      "low": "Clair",
      "medium": "À surveiller",
      "attention": "Priorité"
    },
    "unavailableTitle": "L'analyse IA n'est pas encore configurée",
    "unavailableText": "Le service d’analyse en direct est actuellement indisponible. Réessayez plus tard ou réservez directement votre soin.",
    "errorTitle": "L'analyse n'a pas abouti",
    "errorText": "Le service d’analyse n’a pas répondu ou a rencontré une erreur technique. Réessayez dans quelques instants. Ce message ne signifie pas que votre photo manque de lumière.",
    "resultEyebrow": "Résultat du scan visage",
    "modulesCount": "{count} zones à examiner",
    "modulesSectionText": "Chaque section donne le résultat visible, des gestes quotidiens utiles, et le soin de Skin Glow le plus adapté à ce point.",
    "modulePriorityFallback": "Le scan a détecté un signal visible à surveiller ici. Les points sur la photo indiquent la zone concernée.",
    "moduleScoreLabel": "Clarté de la peau",
    "dailyActionsLabel": "Gestes quotidiens",
    "productsForThisArea": "Recommandé pour cette zone",
    "productsForThisAreaText": "En production, ce sont les produits de la marque correspondant à cette catégorie et à cet actif qui s’affichent ici.",
    "noProductsForModule": "Pas encore de correspondance forte dans le catalogue pour cette zone.",
    "moduleDisclaimer": "Ces gestes sont vos repères au quotidien. Une gêne qui dure (douleur, gonflement, irritation) ? Un dermatologue saura vous accompagner.",
    "moduleClearTitle": "Clair : aucune action nécessaire",
    "moduleClearText": "Cette zone semble saine sur votre photo. Aucun soin ciblé n’est nécessaire ici pour le moment.",
    "modules": {
      "pores": {
        "name": "Pores",
        "causes": [
          "Production excessive de sébum",
          "Perte naturelle de collagène liée à l'âge",
          "Accumulation due à une exfoliation peu fréquente"
        ],
        "tips": [
          "La niacinamide aide à réguler l'excès de sébum et affine l'apparence des pores avec le temps",
          "Une lotion au BHA douce 2 à 3x/semaine évite que les pores ne se bouchent",
          "Le SPF quotidien ralentit la perte de collagène qui dilate les pores"
        ]
      },
      "blackheads": {
        "name": "Points noirs",
        "causes": [
          "Sébum oxydé piégé dans les pores",
          "Accumulation de cellules mortes",
          "Nettoyage peu fréquent ou incomplet"
        ],
        "tips": [
          "Double nettoyage le soir pour retirer complètement protection solaire et sébum",
          "Une lotion au BHA (acide salicylique) aide à dissoudre l'accumulation à l'intérieur des pores",
          "Évitez le gommage agressif : il peut irriter la peau sans réellement désobstruer les pores"
        ]
      },
      "texture": {
        "name": "Texture",
        "causes": [
          "Accumulation de cellules mortes",
          "Déshydratation",
          "Habitudes d'exfoliation irrégulières"
        ],
        "tips": [
          "Un AHA doux 1 à 2x/semaine lisse la texture sans agresser la peau",
          "Superposer de l'hydratation (acide hyaluronique) repulpe et adoucit les zones rugueuses",
          "La régularité compte plus que l'intensité : peu mais souvent bat les traitements occasionnels agressifs"
        ]
      },
      "oiliness": {
        "name": "Peau grasse",
        "causes": [
          "Production de sébum naturellement plus élevée",
          "Nettoyage excessif qui décape la peau",
          "Chaleur et humidité"
        ],
        "tips": [
          "La niacinamide aide à réguler le sébum sans trop assécher",
          "Ne sautez pas l'hydratant : une peau décapée produit souvent plus de sébum pour compenser",
          "Un hydratant gel léger maintient l'équilibre du sébum sans effet gras"
        ]
      },
      "dryness": {
        "name": "Sécheresse",
        "causes": [
          "Barrière cutanée affaiblie",
          "Climat froid ou sec",
          "Sur-exfoliation ou nettoyants agressifs"
        ],
        "tips": [
          "Les céramides aident à reconstruire la barrière d'hydratation naturelle de la peau",
          "Superposez l'acide hyaluronique sur peau humide, puis scellez avec un hydratant",
          "Réduisez les actifs forts (rétinol, AHA/BHA) le temps que la barrière récupère"
        ]
      },
      "redness": {
        "name": "Rougeurs",
        "causes": [
          "Peau réactive ou sensibilisée",
          "Météo, chaleur ou friction",
          "Trop d'actifs superposés en même temps"
        ],
        "tips": [
          "La centella asiatica (cica) est l'un des ingrédients les plus fiables pour apaiser les rougeurs visibles",
          "Simplifiez temporairement votre routine le temps que la peau se calme",
          "Testez les nouveaux actifs sur l'intérieur du bras avant de les appliquer sur le visage"
        ]
      },
      "sensitivity": {
        "name": "Sensibilité",
        "causes": [
          "Barrière cutanée compromise",
          "Usage excessif d'actifs exfoliants",
          "Parfum ou alcool dans les produits"
        ],
        "tips": [
          "Priorisez un hydratant riche en céramides pour reconstruire la barrière avant de réintroduire des actifs",
          "Évitez de superposer plusieurs actifs (rétinol + AHA/BHA) tant que la peau ne s'est pas calmée",
          "Recherchez des formules sans parfum le temps que la barrière récupère"
        ]
      },
      "spots": {
        "name": "Taches brunes",
        "causes": [
          "Exposition aux UV au fil du temps",
          "Marques post-inflammatoires d'anciens boutons",
          "Changements hormonaux"
        ],
        "tips": [
          "La vitamine C le matin aide à estomper les taches et protège contre l'apparition de nouvelles",
          "Le SPF quotidien est le moyen le plus efficace d'empêcher les taches de foncer",
          "La niacinamide peut aider à unifier le teint aux côtés d'un actif éclaircissant"
        ]
      },
      "acne": {
        "name": "Imperfections actives",
        "causes": [
          "Excès de sébum combiné à des pores obstrués",
          "Prolifération bactérienne",
          "Fluctuations hormonales"
        ],
        "tips": [
          "Une lotion au BHA (acide salicylique) aide à désencombrer l'intérieur du pore",
          "Le peroxyde de benzoyle traite localement les boutons actifs et enflammés",
          "Évitez de gratter : cela prolonge la cicatrisation et augmente le risque de marques"
        ]
      },
      "acneScars": {
        "name": "Marques post-acné",
        "causes": [
          "Inflammation liée à d'anciens boutons",
          "Grattage ou pression sur les boutons",
          "Renouvellement cellulaire lent qui laisse les marques visibles plus longtemps"
        ],
        "tips": [
          "La niacinamide et la vitamine C aident toutes deux à estomper les marques persistantes",
          "Une exfoliation douce et régulière (AHA) accélère l'estompage des marques",
          "Un SPF constant évite que les marques ne foncent davantage au soleil"
        ]
      },
      "wrinkles": {
        "name": "Ridules et rides",
        "causes": [
          "Perte naturelle de collagène liée à l'âge",
          "Expressions faciales répétées",
          "Exposition solaire cumulée"
        ],
        "tips": [
          "Le rétinol est l'ingrédient le mieux étudié pour atténuer l'apparence des ridules avec le temps",
          "Les peptides soutiennent la fermeté de la peau aux côtés du rétinol",
          "Le SPF quotidien est ce qui ralentit réellement l'apparition de nouvelles rides"
        ]
      },
      "darkCircles": {
        "name": "Cernes",
        "causes": [
          "Peau fine sous les yeux laissant apparaître les vaisseaux sanguins",
          "Manque de sommeil ou déshydratation",
          "Pigmentation naturelle de la zone"
        ],
        "tips": [
          "Une crème contour des yeux aux peptides peut aider contre les poches et les ridules",
          "Tapotez délicatement les produits avec l'annulaire : ne frottez jamais le contour de l'œil",
          "Le sommeil et l'hydratation ont un effet visible particulièrement marqué sur cette zone"
        ]
      },
      "radiance": {
        "name": "Éclat",
        "causes": [
          "Accumulation de cellules mortes et de teint terne",
          "Déshydratation",
          "Routine irrégulière"
        ],
        "tips": [
          "La vitamine C illumine et apporte un éclat visible avec un usage régulier",
          "Une exfoliation douce révèle une peau plus fraîche en dessous",
          "L'éclat répond vite à l'hydratation : ne sautez pas votre étape hydratant"
        ]
      }
    },
    "dailyActions": {
      "pores": [
        "Nettoyez en douceur le soir pour que protection solaire et sébum ne restent pas dans les pores.",
        "Appliquez un SPF chaque matin ; les dommages solaires aggravent l'apparence dilatée des pores.",
        "Gardez un rythme planifié pour les acides exfoliants plutôt que de les utiliser tous les jours."
      ],
      "blackheads": [
        "Retirez complètement maquillage et protection solaire avant de dormir, puis nettoyez sans frotter.",
        "Utilisez un produit au BHA progressivement, et faites une pause si la peau tiraille ou chauffe.",
        "Évitez les textures lourdes sur le nez et le menton quand la zone est déjà congestionnée."
      ],
      "texture": [
        "Gardez une base simple : nettoyant, hydratant, SPF, avant d'ajouter des actifs forts.",
        "Ne frottez pas la texture ; utilisez l'exfoliation chimique lentement et régulièrement.",
        "Le sommeil et le stress comptent ici car l'irritation peut rendre la texture plus rugueuse."
      ],
      "oiliness": [
        "Nettoyez matin et soir, mais évitez les mousses décapantes qui font rebondir la production de sébum.",
        "Utilisez des textures légères et espacez les produits pour que la routine ne devienne pas grasse.",
        "Buvez de l'eau dans la journée ; la déshydratation peut rendre la peau grasse et tiraillée à la fois."
      ],
      "dryness": [
        "Appliquez l'hydratant pendant que la peau est encore légèrement humide après le nettoyage.",
        "Évitez l'eau chaude et les nettoyages trop longs qui retirent trop de lipides de la barrière.",
        "Superposez l'hydratation d'abord, puis scellez avec une crème quand la peau tiraille."
      ],
      "redness": [
        "Gardez la routine courte quand la peau est réactive : nettoyant, sérum apaisant, hydratant, SPF.",
        "Évitez de superposer acides, rétinoïdes et vitamine C le même soir irrité.",
        "Utilisez de l'eau tiède et pressez les produits délicatement plutôt que de frotter."
      ],
      "sensitivity": [
        "Testez les nouveaux produits pendant plusieurs jours avant de les appliquer sur tout le visage.",
        "Introduisez un seul nouvel actif à la fois pour mieux comprendre les réactions.",
        "Priorisez la réparation de la barrière lors des nuits de récupération plutôt que de courir après des résultats rapides."
      ],
      "spots": [
        "Utilisez un SPF large spectre chaque matin et réappliquez à l'extérieur.",
        "Associez les actifs éclaircissants à de la patience ; un teint visiblement plus uniforme demande des semaines de régularité.",
        "Évitez de gratter les marques car l'inflammation peut approfondir la décoloration."
      ],
      "acne": [
        "Nettoyez après avoir transpiré et retirez la protection solaire avant de dormir.",
        "Gardez les actifs anti-acné ciblés ; trop de couches peut irriter et aggraver les poussées.",
        "Changez souvent de taie d'oreiller et évitez de toucher les boutons actifs pendant la journée."
      ],
      "acneScars": [
        "Protégez les marques du soleil chaque matin ; les UV maintiennent la couleur post-bouton visible plus longtemps.",
        "Pratiquez un resurfaçage doux selon un rythme régulier, pas sur une peau déjà irritée.",
        "Ne grattez pas les boutons en cours de guérison ; une récupération calme réduit les marques restantes."
      ],
      "wrinkles": [
        "Utilisez un SPF quotidien ; l'exposition aux UV est le facteur le plus contrôlable au niveau de la routine.",
        "Réservez les rétinoïdes surtout à la nuit et alternez avec des nuits de récupération.",
        "Hydratez régulièrement pour que les ridules de déshydratation soient moins visibles."
      ],
      "darkCircles": [
        "Un sommeil régulier aide le contour des yeux à paraître moins fatigué.",
        "Utilisez une petite quantité de soin contour des yeux et évitez de frotter la zone.",
        "En cas de poches, essayez une compresse fraîche quelques minutes le matin."
      ],
      "radiance": [
        "Nettoyez le soir pour que l'accumulation terne ne reste pas sous la routine du lendemain.",
        "Hydratez avant l'hydratant crème ; l'éclat baisse souvent quand la peau est déshydratée.",
        "Utilisez un SPF quotidien car pigmentation et teint terne reviennent vite avec l'exposition aux UV."
      ]
    },
    "meshFallback": "Camera indisponible ? Importer une photo",
    "position": {
      "centerFace": "Centrez votre visage dans le guide",
      "moveCloser": "Rapprochez-vous légèrement",
      "moveFarther": "Éloignez-vous légèrement",
      "lookStraight": "Regardez bien la caméra",
      "holdStill": "Restez immobile un instant",
      "improveLighting": "Placez-vous dans une lumière plus douce et plus claire",
      "faceDetected": "Visage aligné. Ne bougez plus.",
      "noFace": "Placez votre visage dans le guide",
      "multipleFaces": "Un seul visage dans le cadre"
    },
    "productTypeLabel": "Type de produit",
    "ingredientLabel": "Actif clé",
    "rateLimitedText": "Trop d’analyses depuis votre connexion. Patientez une minute puis réessayez.",
    "shop": {
      "eyebrow": "Pour les marques",
      "title": "Vos produits, en réponse à chaque peau.",
      "text": "Après le scan, chaque cliente reçoit une routine composée de votre gamme : les bons produits pour ses zones prioritaires, dans le bon ordre, prêts à être ajoutés au panier. Une lecture de peau devient un panier personnalisé.",
      "step": "Étape",
      "slot": "Votre produit ici",
      "addToBasket": "Ajouter au panier",
      "forAreas": "Pour",
      "essential": "Essentiel du quotidien",
      "points": [
        "Produits sélectionnés dans votre catalogue selon la catégorie, les actifs clés et le type de peau",
        "Ajout au panier et liens vers vos fiches produits, sur votre site ou en boutique",
        "Vos teintes, noms, prix et visuels : uniquement sous votre marque",
        "Statistiques agrégées sur les produits les plus recommandés"
      ],
      "note": "Illustration : dans cette démo, les emplacements produits restent vides. En production, ils affichent vos références.",
      "cta": "Le voir avec votre catalogue"
    }
  }
} as const;

export type ScanCopy = (typeof copy)["fr"];

export const SCAN: ScanCopy = copy.fr;
