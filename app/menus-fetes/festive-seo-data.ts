import {
    FORMULES_FETES,
    CARTE_CATEGORIES,
    CARTE_FETES_ITEMS,
} from "../data/menus-fetes";

export interface FestiveFaqItem {
    id: string;
    question: string;
    /** Texte brut exact utilisé dans le schéma JSON-LD FAQPage */
    answerText: string;
}

export const FESTIVE_FAQ: FestiveFaqItem[] = [
    {
        id: "menus-proposes",
        question: "Quels sont les menus et plats proposés pour le Nouvel An et la Saint-Sylvestre 2026 ?",
        answerText:
            "Noël affichant complet, la Maison Compère propose pour le Nouvel An et la Saint-Sylvestre 2026 3 formules complètes en 4 services : la Formule Zakouskis (49 € TVAC/pers.), la Formule Réveillon (59 € TVAC/pers.) et la Formule Prestige (69 € TVAC/pers.). Vous pouvez également composer votre repas librement grâce à notre carte à l'unité (Le Livret de Table) : zakouskis froids (4 €/pièce), potages veloutés (4 €/portion), entrées froides et chaudes (foie gras de canard mi-cuit maison, carpaccio de Saint-Jacques, cassolette de ris de veau, raviolis aux girolles de 22 € à 24 €), plats de fête avec garnitures (filet de chevreuil rôti, suprême de pintadeau au miel, pavé de saumon à l'oseille de 30 € à 36 €) et bûchettes individuelles de la pâtisserie La Pavée (8 €/pièce)."
    },
    {
        id: "date-limite-commande",
        question: "Jusqu'à quelle date peut-on commander les menus de fêtes ?",
        answerText:
            "Les commandes pour Noël (24 au 29 décembre 2026 inclus) affichent désormais complet. Nos menus de fêtes restent disponibles pour le Nouvel An et jusqu'au 5 janvier 2027 inclus. Les commandes en ligne sont enregistrées au plus tard 4 jours avant la date de retrait souhaitée (délai J-4), sous réserve des disponibilités de notre atelier. Pour le réveillon du 31 décembre ainsi que le 1er janvier, nous vous invitons à réserver le plus tôt possible. Toute commande validée avant le 1er décembre bénéficie d'une remise anticipée de -5 %, applicable à l'acompte de 30 % comme au paiement intégral."
    },
    {
        id: "retrait-livraison",
        question: "Où et quand retirer sa commande de fêtes ?",
        answerText:
            "Le retrait des commandes s'effectue directement à notre atelier situé Rue Potay 3, 4470 Saint-Georges-sur-Meuse (accès rapide via l'autoroute E42). Les dates de Noël (24 au 29 décembre) affichent complet. Pour le Nouvel An — notamment le 31 décembre et le 1er janvier — deux créneaux vous sont proposés : la veille du repas entre 14h00 et 18h00, ou le jour même entre 08h00 et 12h00. Une livraison à domicile en Hesbaye et en province de Liège (Verlaine, Amay, Waremme, Ans, Grâce-Hollogne, Huy, Liège et communes voisines) est également possible sur demande selon nos conditions."
    },
    {
        id: "rechauffage-dressage",
        question: "Comment réchauffer et dresser les plats le jour du réveillon ?",
        answerText:
            "Tous nos plats, entrées chaudes, sauces et garnitures sont conditionnés en barquettes et contenants adaptés au transport et à la conservation au réfrigérateur. Une notice de réchauffage et de dressage claire vous est remise lors du retrait : elle précise les températures et durées exactes au four traditionnel ou à feu doux afin de conserver la tendreté des viandes (chevreuil, pintadeau, ris de veau), la tenue du saumon et l'onctuosité des sauces, sans passer votre soirée en cuisine."
    },
    {
        id: "carte-allergenes",
        question: "Peut-on commander à la carte ou adapter un menu en cas d'allergie ?",
        answerText:
            "Oui, vous pouvez commander chaque préparation à l'unité via notre Livret de Table ou panacher différentes formules selon les goûts de vos convives. Les allergènes majeurs de nos préparations sont consultables sur notre page Allergènes (/allergenes). En cas d'allergie, d'intolérance alimentaire ou de demande d'adaptation particulière, prenez contact avec notre équipe via notre page Contact (/contact) ou par téléphone au +32 468 38 50 82 avant de valider votre réservation."
    },
    {
        id: "paiement-convives",
        question: "Comment fonctionnent le règlement et l'ajustement du nombre de convives ?",
        answerText:
            "Lors de votre commande en ligne, vous pouvez régler la totalité (100 %) par virement bancaire à l'aide du QR code SEPA EPC fourni immédiatement, ou opter jusqu'au 10 décembre pour un acompte de 30 %. Le choix de l'acompte de 30 % vous permet d'ajuster le nombre de convives ou d'ajouter des portions supplémentaires jusqu'à 7 jours avant la date de retrait (J-7) depuis votre espace de suivi, le solde de 70 % étant à régler au plus tard à J-7."
    }
];

export const menusFetesJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "FAQPage",
            "@id": "https://www.traiteur-compere.be/menus-fetes#faq",
            "url": "https://www.traiteur-compere.be/menus-fetes",
            "mainEntity": FESTIVE_FAQ.map((faq) => ({
                "@type": "Question",
                "name": faq.question,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": faq.answerText
                }
            }))
        },
        {
            "@type": "Menu",
            "@id": "https://www.traiteur-compere.be/menus-fetes#menu",
            "name": "Menus de Fêtes 2026 : Nouvel An & Saint-Sylvestre — Traiteur Compère",
            "description": "Noël complet — Menus 4 services et plats de fêtes préparés maison à la commande dans notre atelier de Saint-Georges-sur-Meuse (Liège) pour le Nouvel An et la Saint-Sylvestre 2026.",
            "url": "https://www.traiteur-compere.be/menus-fetes",
            "inLanguage": "fr-BE",
            "hasMenuSection": [
                {
                    "@type": "MenuSection",
                    "name": "Formules Menus de Fêtes 2026 (4 Services)",
                    "description": "3 menus complets en 4 services préparés maison, prêts à réchauffer.",
                    "hasMenuItem": FORMULES_FETES.map((formule) => ({
                        "@type": "MenuItem",
                        "name": formule.title,
                        "description": `${formule.subtitle} Composition : ${formule.steps.map((s) => s.stepTitle).join(", ")}.`,
                        "offers": {
                            "@type": "Offer",
                            "price": formule.price.toFixed(2),
                            "priceCurrency": "EUR",
                            "availability": "https://schema.org/InStock",
                            "url": "https://www.traiteur-compere.be/menus-fetes#formules"
                        }
                    }))
                },
                ...CARTE_CATEGORIES.map((cat) => ({
                    "@type": "MenuSection",
                    "name": cat.label,
                    "description": cat.description,
                    "hasMenuItem": CARTE_FETES_ITEMS.filter((item) => item.category === cat.id).map((item) => ({
                        "@type": "MenuItem",
                        "name": item.title,
                        "description": item.description || `${item.categoryLabel} préparé maison par Traiteur Compère (${item.priceFormatted} / ${item.unitLabel}).`,
                        "offers": {
                            "@type": "Offer",
                            "price": item.price.toFixed(2),
                            "priceCurrency": "EUR",
                            "availability": "https://schema.org/InStock",
                            "url": "https://www.traiteur-compere.be/menus-fetes#carte-libre"
                        }
                    }))
                }))
            ]
        },
        {
            "@type": "OfferCatalog",
            "@id": "https://www.traiteur-compere.be/menus-fetes#catalog",
            "name": "Catalogue Menus de Fêtes 2026 (Nouvel An / Saint-Sylvestre) — Traiteur Compère",
            "url": "https://www.traiteur-compere.be/menus-fetes",
            "itemListElement": FORMULES_FETES.map((formule) => ({
                "@type": "Offer",
                "price": formule.price.toFixed(2),
                "priceCurrency": "EUR",
                "availability": "https://schema.org/InStock",
                "url": "https://www.traiteur-compere.be/menus-fetes#formules",
                "itemOffered": {
                    "@type": "Product",
                    "name": `${formule.title} — Menu de Fêtes 2026`,
                    "description": `${formule.subtitle} Menu 4 services préparé maison à l'atelier Traiteur Compère de Saint-Georges-sur-Meuse.`,
                    "image": "https://www.traiteur-compere.be/images/menus-fetes-2026.jpg",
                    "brand": {
                        "@type": "Brand",
                        "name": "Traiteur Compère"
                    },
                    "offers": {
                        "@type": "Offer",
                        "price": formule.price.toFixed(2),
                        "priceCurrency": "EUR",
                        "availability": "https://schema.org/InStock",
                        "url": "https://www.traiteur-compere.be/menus-fetes#formules"
                    }
                }
            }))
        }
    ]
};
