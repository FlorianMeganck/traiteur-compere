"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Sprout, Shell, Flower2, FlaskConical, LucideIcon, Check, Flame } from "lucide-react";
import Link from "next/link";

// --- DATA ---

type BBQType = 'classique' | 'compose' | 'dinatoire' | 'mer' | 'vegetarien' | 'cochon' | 'porchetta' | 'nobles';

const BBQ_OPTIONS: Record<BBQType, {
    label: string;
    composition: string[];
    description: string;
    prices: { small: string; medium: string; large: string }; // small: <25, medium: 25-250 (or similar), large: >250
    counts: { small: string; medium: string; large: string }; // thresholds text
    priceDetails?: { small?: string; medium?: string; large?: string }; // subtitle price details
    isFlatRate?: boolean; // For Cochon/Porchetta fixed price logic if needed, though structure handles it
    tiers: { count: string; price: string }[];
}> = {
    classique: {
        label: "Barbecue Classique",
        description: "L'incontournable de l'été. Des grillades savoureuses préparées avec soin.",
        composition: [
            "3 Viandes au choix (Saucisses, Merguez, Brochettes...)",
            "Assortiment de salades fraîches",
            "Pommes de terre grenailles & Pâtes",
            "Sauces maison & Pain artisanal"
        ],
        prices: { small: "17€", medium: "15€", large: "Sur devis" },
        counts: { small: "Moins de 25 pers.", medium: "25 à 250 pers.", large: "Plus de 250 pers." },
        tiers: [
            { count: "Moins de 30 pers.", price: "17€" },
            { count: "30 à 90 pers.", price: "16€" },
            { count: "90 à 170 pers.", price: "15€" },
            { count: "170 à 250 pers.", price: "14€" },
            { count: "Plus de 250 pers.", price: "Sur devis" }
        ]
    },
    compose: {
        label: "Barbecue Composé",
        description: "Un menu complet avec entrées et plats pour un repas équilibré.",
        composition: [
            "2 Entrées au choix (Scampi, Saumon, Tartare...)",
            "2 Plats au choix (Côte d'agneau, Contrefilet...)",
            "Accompagnements chauds & froids à volonté"
        ],
        prices: { small: "23€", medium: "22€", large: "Sur devis" },
        counts: { small: "Moins de 30 pers.", medium: "30 à 250 pers.", large: "Plus de 250 pers." },
        tiers: [
            { count: "Moins de 30 pers.", price: "23€" },
            { count: "30 à 90 pers.", price: "22€" },
            { count: "90 à 170 pers.", price: "21€" },
            { count: "170 à 250 pers.", price: "20€" },
            { count: "Plus de 250 pers.", price: "Sur devis" }
        ]
    },
    dinatoire: {
        label: "Barbecue Dînatoire",
        description: "Une formule élégante en deux services pour prendre le temps de déguster.",
        composition: [
            "1er Service à table (Lasagne, Chili, Paëlla...)",
            "2ème Service : Barbecue varié à volonté",
            "Buffet de salades & féculents"
        ],
        prices: { small: "27€", medium: "25,50€", large: "Sur devis" },
        counts: { small: "Moins de 30 pers.", medium: "30 à 250 pers.", large: "Plus de 250 pers." },
        tiers: [
            { count: "Moins de 30 pers.", price: "27€" },
            { count: "30 à 90 pers.", price: "25,50€" },
            { count: "90 à 170 pers.", price: "24€" },
            { count: "170 à 250 pers.", price: "22,50€" },
            { count: "Plus de 250 pers.", price: "Sur devis" }
        ]
    },
    mer: {
        label: "Barbecue Fruits de mer",
        description: "La fraîcheur de l'océan sur votre grill. Une sélection premium.",
        composition: [
            "Gambas géantes & Homard grillé",
            "Brochettes de St-Jacques & Scampis",
            "Pavé de Saumon papilloté",
            "Salades fraîcheur & Sauces citronnées"
        ],
        prices: { small: "33€", medium: "31,50€", large: "Sur devis" },
        counts: { small: "Moins de 30 pers.", medium: "30 à 250 pers.", large: "Plus de 250 pers." },
        tiers: [
            { count: "Moins de 30 pers.", price: "33€" },
            { count: "30 à 90 pers.", price: "31,50€" },
            { count: "90 à 170 pers.", price: "30,50€" },
            { count: "170 à 250 pers.", price: "29,50€" },
            { count: "Plus de 250 pers.", price: "Sur devis" }
        ]
    },
    vegetarien: {
        label: "Barbecue Végétarien",
        description: "Une alternative gourmande et créative 100% végétarienne.",
        composition: [
            "Halloumi grillé & Brochettes de légumes",
            "Portobellos farcis & Maïs grillé",
            "Grand buffet de salades composées",
            "Pommes de terre & Sauces végétales"
        ],
        prices: { small: "13€", medium: "12,50€", large: "Sur devis" },
        counts: { small: "Moins de 30 pers.", medium: "30 à 250 pers.", large: "Plus de 250 pers." },
        tiers: [
            { count: "Moins de 30 pers.", price: "13€" },
            { count: "30 à 90 pers.", price: "12,50€" },
            { count: "90 à 170 pers.", price: "12€" },
            { count: "170 à 250 pers.", price: "11€" },
            { count: "Plus de 250 pers.", price: "Sur devis" }
        ]
    },
    cochon: {
        label: "Cochon de Lait",
        description: "La pièce maîtresse de votre événement, cuite à la broche sous vos yeux.",
        composition: [
            "Cochon de lait entier rôti à la broche (300g/pers)",
            "Laqué au miel et aux épices douces",
            "Buffet complet de crudités et féculents",
            "Sauces maison"
        ],
        prices: { small: "36€", medium: "33€", large: "Sur devis" },
        counts: { small: "Moins de 25 pers.", medium: "25 à 180 pers.", large: "Plus de 180 pers." },
        tiers: [
            { count: "Moins de 25 pers.", price: "36€" },
            { count: "25 à 180 pers.", price: "33€" },
            { count: "Plus de 180 pers.", price: "Sur devis" }
        ]
    },
    porchetta: {
        label: "Porchetta",
        description: "Une spécialité italienne rôtie aux herbes, juteuse et parfumée.",
        composition: [
            "Porchetta artisanale rôtie (300g/pers)",
            "Marinade aux herbes fraîches et ail",
            "Accompagnements chauds (Gratin, Grenailles...)",
            "Salades variées"
        ],
        prices: { small: "26,50€", medium: "24€", large: "Sur devis" },
        counts: { small: "Moins de 25 pers.", medium: "25 à 180 pers.", large: "Plus de 180 pers." },
        tiers: [
            { count: "Moins de 25 pers.", price: "26,50€" },
            { count: "25 à 180 pers.", price: "24€" },
            { count: "Plus de 180 pers.", price: "Sur devis" }
        ]
    },
    nobles: {
        label: "Viandes Nobles",
        description: "L'excellence pour les amateurs de viandes d'exception.",
        composition: [
            "Tomahawk, Côte à l'os maturée",
            "Entrecôte Irlandaise & Black Angus",
            "Filet pur et viandes d'exception",
            "Accompagnements premium & Sauces truffées"
        ],
        prices: { small: "49,50€", medium: "47,50€", large: "Sur devis" },
        counts: { small: "Moins de 30 pers.", medium: "30 à 250 pers.", large: "Plus de 250 pers." },
        tiers: [
            { count: "Moins de 30 pers.", price: "49,50€" },
            { count: "30 à 90 pers.", price: "47,50€" },
            { count: "90 à 170 pers.", price: "46€" },
            { count: "170 à 250 pers.", price: "44,50€" },
            { count: "Plus de 250 pers.", price: "Sur devis" }
        ]
    }
};

type BuffetFroidType = 'campagnard' | 'ardenais' | 'reception' | 'gala' | 'gibier';

const BUFFETS_FROIDS_OPTIONS: Record<BuffetFroidType, {
    label: string;
    id: string;
    description: string;
    composition: string[];
    smallPrice: number;
    mediumPrice: number;
    image: string;
}> = {
    campagnard: {
        label: "Campagnard",
        id: "buffet_campagnard",
        description: "Un assortiment rustique et généreux, parfait pour une ambiance conviviale.",
        composition: [
            "Assortiment de charcuteries artisanales",
            "Pâté de campagne et cornichons",
            "Salades de pommes de terre",
            "Crudités variées et œuf dur"
        ],
        smallPrice: 18,
        mediumPrice: 16,
        image: '/images/buffet-campagnard.jpg'
    },
    ardenais: {
        label: "Ardennais",
        id: "buffet_ardenais",
        description: "Les délices de l'Ardenne avec des charcuteries et viandes froides régionales.",
        composition: [
            "Jambon d'Ardenne et saucisson gaumais",
            "Boudin blanc et noir",
            "Rôti de porc froid moutardé",
            "Salades et féculents"
        ],
        smallPrice: 20,
        mediumPrice: 18,
        image: '/images/buffet-ardennais.jpg'
    },
    reception: {
        label: "Réception",
        id: "buffet_reception",
        description: "Un buffet élégant mêlant viandes fines et poissons délicats.",
        composition: [
            "Saumon fumé extra doux",
            "Carpaccio de bœuf parfumé",
            "Assortiment de viandes froides nobles",
            "Salades raffinées"
        ],
        smallPrice: 22,
        mediumPrice: 20,
        image: '/images/Buffet-froid-reception.jpeg'
    },
    gala: {
        label: "Gala",
        id: "buffet_gala",
        description: "Le summum du raffinement avec fruits de mer, foie gras et créations du chef.",
        composition: [
            "Foie gras mi-cuit et confit d'oignons",
            "Cascade de fruits de mer",
            "Médaillon de saumon en belle-vue",
            "Salades prestige"
        ],
        smallPrice: 24,
        mediumPrice: 22,
        image: '/images/buffet_gala.png'
    },
    gibier: {
        label: "Gibier",
        id: "buffet_gibier",
        description: "Un buffet de caractère aux saveurs forestières et festives, préparé artisanalement.",
        composition: [
            "Jambon de sanglier et assortiment de pâtés de gibier",
            "Assortiment de boudins de Noël et mousse de foie",
            "Dinde et canard farcis, rosbif, rôti de porc cuit et pilons de poulet",
            "Duo de saumon et tomate-crevettes grises"
        ],
        smallPrice: 25,
        mediumPrice: 23,
        image: '/images/buffet-gibier.jpg'
    }
};

const aperitifsData = {
    zakouskis: {
        id: 'zakouskis',
        title: 'Zakouskis',
        desc: "Des bouchées raffinées pour éveiller les papilles. Découvrez nos créations déclinées en gammes Classique, Internationale et Premium.",
        image: '/images/zakouskis.jpeg',
        composition: [
            "Légumes & Végé (ex: Arancini à la truffe, Falafel)",
            "Poisson & Mer (ex: Saint-Jacques snackée, Lobster roll)",
            "Viande & Volaille (ex: Mini burger Black Angus, Tataki)",
            "Tarification à la pièce (de 2,00€ à 4,50€)"
        ]
    },
    verrines: {
        id: 'verrines',
        title: 'Verrines (Apéritives ou Dînatoires)',
        desc: "Élégantes et savoureuses, nos verrines se déclinent en format apéritif (6cl) ou dînatoire (12cl) pour s'adapter à votre événement.",
        image: '/images/verrines.jpeg',
        composition: [
            "Végétariennes (ex: Burrata pesto, Mousse de ricotta)",
            "Poisson & Mer (ex: Ceviche de langoustine, Tartare saumon)",
            "Viande & Volaille (ex: Carpaccio de bœuf, Parmentier de canard)",
            "Tarification au format (de 2,00€ à 5,00€)"
        ]
    },
    pains_garnis: {
        id: 'pains_garnis',
        title: 'Petits Pains & Wraps',
        desc: "L'authenticité au creux de la main. Parfait pour vos déjeuners d'entreprise ou réceptions en journée.",
        image: '/images/petits_pains.jpeg',
        composition: [
            "Pains Classiques Fermés (ex: Crabe fondant, Américain)",
            "Pains Signature (ex: Le Suédois, L'Italien, Le Périgord)",
            "Pains Ouverts Festifs (décorés de fleurs comestibles)",
            "L'Instant Wraps (ex: Le Norvégien, Le Maraîcher)"
        ]
    }
};

const FORMULES = [
    {
        tag: "BBQ & Feu de bois",
        title: "Le Barbecue sur Mesure",
        description: "Configurez votre barbecue idéal parmi nos 8 formules exclusives.",
        price: "Dès 11€ / pers",
        image: "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?q=80&w=2070&auto=format&fit=crop",
        items: [],
        imageStyle: "rounded-t-2xl"
    }
];

type AllergenData = {
    label: string;
    image?: string;
    icon?: LucideIcon;
};

const ALLERGEN_ICONS: Record<string, AllergenData> = {
    // 10 Images
    nut: { image: "/allergene/amande.png", label: "Amande (Fruits à coque)" },
    arachide: { image: "/allergene/arachide.png", label: "Arachide" },
    celeri: { image: "/allergene/celeri.png", label: "Céleri" },
    fish: { image: "/allergene/poisson.png", label: "Poisson" },
    sesame: { image: "/allergene/sesame.png", label: "Sésame" },
    gluten: { image: "/allergene/ble.png", label: "Blé (Gluten)" },
    lait: { image: "/allergene/lait.png", label: "Lait" },
    moutarde: { image: "/allergene/moutarde.png", label: "Moutarde" },
    egg: { image: "/allergene/oeuf.png", label: "Œufs" },
    crustace: { image: "/allergene/crustace.png", label: "Crustacés" },

    // 4 Icônes Lucide
    soja: { icon: Sprout, label: "Soja" },
    mollusque: { icon: Shell, label: "Mollusques" },
    lupin: { icon: Flower2, label: "Lupin" },
    sulfite: { icon: FlaskConical, label: "Sulfites" },
};

interface FormuleType {
    tag: string;
    title: string;
    description: string;
    price: string;
    image: string;
    items: string[];
    allergens?: string[];
    imageStyle?: string;
}

const SectionTitle = ({ title }: { title: string }) => (
    <div className="mt-24 mb-12 text-center">
        <h2 className="text-3xl md:text-4xl font-serif text-neutral-900 mb-4">{title}</h2>
        <div className="w-16 h-1 bg-[#D4AF37] mx-auto rounded-full"></div>
    </div>
);

const AllergenLink = ({ section }: { section: string }) => (
    <div className="text-center mt-2 mb-8">
        <Link href={`/allergenes?section=${section}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs font-bold text-[#927116] hover:underline uppercase tracking-widest px-4 py-2 rounded-full border border-[#D4AF37]/40 hover:bg-[#D4AF37]/10 transition-colors">
            ℹ️ Consulter la matrice des allergènes
        </Link>
    </div>
);

function BuffetChaudSection() {
    const [services, setServices] = useState<number>(3);

    const descriptions = {
        2: "Un plat mijoté savoureux (comme notre Carbonnade flamande ou une Blanquette de veau) accompagné de ses féculents et crudités, suivi d'un buffet de desserts gourmands.",
        3: "Une entrée raffinée servie à table (ex: Croûte de pâté au poivre), suivie d'un généreux buffet chaud avec deux choix de viandes, et clôturé par notre farandole de douceurs.",
        4: "Démarrez avec un assortiment de zakouskis, suivi d'une entrée. Place ensuite au grand buffet chaud (viandes et poissons), et terminez sur une note sucrée ou un plateau de fromages affinés.",
        5: "L'expérience ultime. Zakouskis en réception, double entrée (froide puis chaude), le majestueux buffet chaud garni, le buffet de fromages de nos régions, et la cascade de desserts."
    };

    const images = {
        2: "/images/buffet-2.jpeg",
        3: "/images/buffet-3.jpg",
        4: "/images/buffet-4.jpg",
        5: "/images/buffet-5.jpg"
    };

    return (
        <div className="flex flex-col lg:flex-row gap-12 items-center mb-32">
            {/* Colonne Gauche : Image */}
            <div className="w-full lg:w-1/2 relative aspect-[4/3] rounded-3xl overflow-hidden shadow-xl">
                <Image
                    src={images[services as keyof typeof images]}
                    alt={`Buffet Chaud ${services} services - Traiteur Compère`}
                    fill
                    className="object-cover transition-all duration-300"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                />
            </div>

            {/* Colonne Droite : Contenu Nettoyé */}
            <div className="w-full lg:w-1/2 flex flex-col items-start">
                <p className="text-neutral-500 font-light mb-8 leading-relaxed">
                    Notre offre prestige pour vos événements d'exception. Choisissez le format qui vous convient, et nous élaborerons ensemble un menu chaud personnalisé selon les saisons et vos envies.
                </p>

                {/* NOUVEAU TITRE DYNAMIQUE PLUS PETIT */}
                <h3 className="text-sm font-bold text-black uppercase tracking-widest mb-4">
                    Menu {services} Services
                </h3>

                {/* Boutons de sélection */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-8 w-full">
                    {[2, 3, 4, 5].map((num) => (
                        <button
                            type="button"
                            key={num}
                            onClick={() => setServices(num)}
                            className={`px-3 py-3 rounded-lg text-xs sm:text-sm font-bold tracking-wider uppercase transition-all duration-300 border flex flex-col items-center justify-center text-center gap-1 w-full cursor-pointer
                            ${services === num
                                    ? 'bg-black text-[#D4AF37] border-black shadow-lg sm:scale-105'
                                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-[#D4AF37] hover:text-black hover:bg-neutral-50'
                                }`}
                        >
                            {num} Services
                        </button>
                    ))}
                </div>

                {/* Encadré Composition (Design calqué sur le Gala) */}
                <div className="w-full bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-neutral-100 mb-8">
                    <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-4">
                        Exemple de Composition ({services} services)
                    </h3>
                    <p className="text-neutral-600 italic leading-relaxed min-h-[80px]">
                        "{descriptions[services as keyof typeof descriptions]}"
                    </p>
                </div>

                <div className="mb-8 w-full">
                    <AllergenLink section="buffets" />
                </div>

                {/* Bouton d'action */}
                <div className="w-full flex justify-center">
                    <Link
                        href={`/contact?formule=buffet-chaud&services=${services}`}
                        className="inline-flex items-center justify-center bg-black text-[#D4AF37] px-8 py-4 rounded-full font-bold uppercase tracking-widest text-sm hover:bg-[#D4AF37] hover:text-black transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 w-full md:w-auto"
                    >
                        Composer mon menu {services} services
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default function Formules() {
    const [activeAperitifTab, setActiveAperitifTab] = useState('zakouskis');
    const [activeBuffetTab, setActiveBuffetTab] = useState<BuffetFroidType>('campagnard');

    return (
        <main className="min-h-screen pt-44 md:pt-48 pb-20 bg-gray-50 overflow-x-hidden">
            <div className="max-w-7xl mx-auto px-6">

                {/* HEADER */}
                <header className="text-center mb-16 space-y-6">
                    <h1 className="text-4xl md:text-6xl font-serif text-black">Nos Formules Gourmandes</h1>
                    <p className="text-gray-600 max-w-2xl mx-auto text-lg leading-relaxed">
                        Découvrez nos compositions pensées pour tous vos événements.
                        Du simple buffet aux plats mijotés, nous avons la formule qu&apos;il vous faut.
                    </p>
                </header>

                {/* SECTION BARBECUES */}
                <div className="space-y-24 mb-24">
                    {FORMULES.map((formule, index) => (
                        <div key={index}>
                            {index === 0 && <SectionTitle title="Barbecues" />}
                            <FormuleSection formule={formule} index={index} />
                        </div>
                    ))}
                </div>

                {/* SECTION APÉRITIFS */}
                <section id="aperitifs" className="scroll-mt-40 md:scroll-mt-44 py-16 bg-white rounded-3xl mb-24 shadow-sm border border-neutral-100">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                        <div className="text-center mb-12">
                            <SectionTitle title="Apéritifs & Mises en bouche" />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                            {/* Colonne Gauche : Onglets & Infos */}
                            <div className="lg:col-span-5 space-y-8 lg:order-last">

                                {/* Navigation des onglets */}
                                <div className="flex flex-wrap gap-2">
                                    {Object.keys(aperitifsData).map((key) => (
                                        <button
                                            key={key}
                                            onClick={() => setActiveAperitifTab(key)}
                                            className={`px-4 py-3 rounded-lg text-sm font-bold tracking-wider uppercase transition-all duration-300 flex-1 min-w-[140px] border flex flex-col items-center justify-center text-center gap-1 ${activeAperitifTab === key
                                                ? "bg-black text-[#D4AF37] border-black shadow-lg sm:scale-105"
                                                : "bg-white text-neutral-500 border-neutral-200 hover:border-[#D4AF37] hover:text-black hover:bg-neutral-50"
                                                }`}
                                        >
                                            {key === 'pains_garnis' ? 'Petits Pains' : aperitifsData[key as keyof typeof aperitifsData].title.split(' ')[0]}
                                        </button>
                                    ))}
                                </div>

                                {/* Contenu Dynamique */}
                                <div className="animate-fade-in">
                                    <h3 className="text-2xl font-bold text-neutral-800 mb-4">{aperitifsData[activeAperitifTab as keyof typeof aperitifsData].title}</h3>
                                    <p className="text-neutral-600 mb-6 leading-relaxed">
                                        {aperitifsData[activeAperitifTab as keyof typeof aperitifsData].desc}
                                    </p>

                                    <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-100 mb-8">
                                        <h4 className="text-sm font-bold text-black uppercase tracking-widest mb-4">À la carte</h4>
                                        <ul className="grid grid-cols-1 gap-3">
                                            {aperitifsData[activeAperitifTab as keyof typeof aperitifsData].composition.map((item, idx) => (
                                                <li key={idx} className="flex items-start gap-3 text-neutral-700 text-sm">
                                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                                    <span>{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {activeAperitifTab === 'zakouskis' && <AllergenLink section="zakouskis" />}
                                    {activeAperitifTab === 'verrines' && <AllergenLink section="verrines" />}
                                    {activeAperitifTab === 'pains_garnis' && <AllergenLink section="pains" />}

                                    {/* Boutons de Convives */}
                                    <div className="grid grid-cols-2 gap-3 md:gap-4 mt-8">
                                        {activeAperitifTab === 'zakouskis' || activeAperitifTab === 'pains_garnis' || activeAperitifTab === 'verrines' ? (
                                            <>
                                                {/* 4 Boutons partagés pour Pains, Zakouskis et Verrines */}
                                                <Link href={`/contact?menu=${activeAperitifTab}&convives=moins_25`} className="w-full bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5">
                                                    <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Moins de 25 pers.</p>
                                                    <p className="text-xl font-bold text-neutral-800 font-serif">Prix sur sélection</p>
                                                </Link>
                                                <Link href={`/contact?menu=${activeAperitifTab}&convives=25_100`} className="w-full bg-black p-4 rounded-xl text-center shadow-lg transform hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-center cursor-pointer relative overflow-hidden sm:scale-105">
                                                    <div className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]" />
                                                    <p className="text-xs font-bold text-[#D4AF37] mb-1 uppercase tracking-wider">25 à 100 pers.</p>
                                                    <p className="text-xl font-bold text-white font-serif">Prix sur sélection</p>
                                                </Link>
                                                <Link href={`/contact?menu=${activeAperitifTab}&convives=100_200`} className="w-full bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5">
                                                    <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">100 à 200 pers.</p>
                                                    <p className="text-xl font-bold text-neutral-800 font-serif">Prix sur sélection</p>
                                                </Link>
                                                <Link href={`/contact?menu=${activeAperitifTab}&convives=plus_200`} className="w-full bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5">
                                                    <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Plus de 200 pers.</p>
                                                    <p className="text-xl font-bold text-neutral-800 font-serif">Dégressifs</p>
                                                </Link>
                                            </>
                                        ) : null}
                                    </div>
                                </div>
                            </div>

                            {/* Colonne Droite : Image Dynamique */}
                            <div className="lg:col-span-7 h-[300px] sm:h-[420px] lg:h-[500px] relative rounded-3xl overflow-hidden shadow-2xl animate-fade-in lg:order-first">
                                <Image
                                    src={aperitifsData[activeAperitifTab as keyof typeof aperitifsData].image}
                                    alt={`Apéritif ${aperitifsData[activeAperitifTab as keyof typeof aperitifsData].title} - Traiteur Compère`}
                                    fill
                                    priority
                                    className="object-cover"
                                    sizes="(max-width: 1024px) 100vw, 58vw"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* SECTION BUFFETS FROIDS */}
                <section id="buffets-froids" className="scroll-mt-40 md:scroll-mt-44 mb-24">
                    <div>
                        <SectionTitle title="Buffets Froids" />

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                            {/* Colonne Gauche : Onglets & Infos */}
                            <div className="lg:col-span-5 space-y-8">

                                {/* Navigation des onglets (3 en haut, 2 centrés en bas sur sm+) */}
                                <div className="flex flex-wrap justify-center gap-2.5">
                                    {(Object.keys(BUFFETS_FROIDS_OPTIONS) as Array<BuffetFroidType>).map((key) => (
                                        <button
                                            key={key}
                                            onClick={() => setActiveBuffetTab(key)}
                                            className={`px-4 py-3 rounded-lg text-xs sm:text-sm font-bold tracking-wider uppercase transition-all duration-300 w-[calc(50%-0.375rem)] sm:w-[calc(33.333%-0.5rem)] border flex flex-col items-center justify-center text-center gap-1 whitespace-nowrap ${activeBuffetTab === key
                                                ? "bg-black text-[#D4AF37] border-black shadow-md"
                                                : "bg-white text-neutral-500 border-neutral-200 hover:border-[#D4AF37] hover:text-black hover:bg-neutral-50"
                                                }`}
                                        >
                                            {BUFFETS_FROIDS_OPTIONS[key].label}
                                        </button>
                                    ))}
                                </div>

                                {/* Contenu Dynamique */}
                                <div className="animate-fade-in">
                                    <h3 className="text-2xl font-bold text-neutral-800 mb-4">{BUFFETS_FROIDS_OPTIONS[activeBuffetTab].label}</h3>
                                    <p className="text-neutral-600 mb-6 leading-relaxed">
                                        {BUFFETS_FROIDS_OPTIONS[activeBuffetTab].description}
                                    </p>

                                    <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-100 mb-8">
                                        <h4 className="text-sm font-bold text-black uppercase tracking-widest mb-4">Composition</h4>
                                        <ul className="grid grid-cols-1 gap-3">
                                            {BUFFETS_FROIDS_OPTIONS[activeBuffetTab].composition.map((item, idx) => (
                                                <li key={idx} className="flex items-start gap-3 text-neutral-700 text-sm">
                                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                                    <span>{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <AllergenLink section="buffets" />

                                    {/* Boutons de Prix / Convives */}
                                    <div className="flex flex-wrap gap-4 mt-8">
                                        <Link
                                            href={`/contact?menu=${BUFFETS_FROIDS_OPTIONS[activeBuffetTab].id}&convives=moins_25`}
                                            className="flex-1 min-w-[140px] bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                                        >
                                            <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">10 à 24 pers.</p>
                                            <p className="text-xl font-bold text-neutral-800 font-serif">{BUFFETS_FROIDS_OPTIONS[activeBuffetTab].smallPrice}€ <span className="text-sm font-normal text-neutral-500 font-sans">/ pers HTVA</span></p>
                                        </Link>

                                        <Link
                                            href={`/contact?menu=${BUFFETS_FROIDS_OPTIONS[activeBuffetTab].id}&convives=25_250`}
                                            className="flex-1 min-w-[140px] bg-black p-4 rounded-xl text-center shadow-lg transform hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-center cursor-pointer relative overflow-hidden sm:scale-105"
                                        >
                                            <div className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]" />
                                            <p className="text-xs font-bold text-[#D4AF37] mb-1 uppercase tracking-wider">25 à 250 pers.</p>
                                            <p className="text-2xl font-bold text-white font-serif">{BUFFETS_FROIDS_OPTIONS[activeBuffetTab].mediumPrice}€ <span className="text-sm font-normal text-neutral-300 font-sans">/ pers HTVA</span></p>
                                        </Link>

                                        <Link
                                            href={`/contact?menu=${BUFFETS_FROIDS_OPTIONS[activeBuffetTab].id}&convives=plus_250`}
                                            className="flex-1 min-w-[140px] bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                                        >
                                            <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Plus de 250 pers.</p>
                                            <p className="text-xl font-bold text-neutral-800 font-serif">Sur devis</p>
                                        </Link>
                                    </div>

                                    <p className="mt-4 text-xs font-semibold text-[#996515] bg-[#FAF8F5] border border-[#E8E2D5] rounded-xl px-4 py-2.5 text-center">
                                        ℹ️ Commande minimum de 10 personnes
                                    </p>
                                </div>
                            </div>

                            {/* Colonne Droite : Image Dynamique */}
                            <div className="lg:col-span-7 h-[300px] sm:h-[420px] lg:h-[500px] relative rounded-3xl overflow-hidden shadow-2xl animate-fade-in">
                                <Image
                                    src={BUFFETS_FROIDS_OPTIONS[activeBuffetTab].image}
                                    alt={`Buffet froid ${BUFFETS_FROIDS_OPTIONS[activeBuffetTab].label} - Traiteur Compère`}
                                    fill
                                    className="object-cover"
                                    sizes="(max-width: 1024px) 100vw, 58vw"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* SECTION BUFFETS CHAUDS */}
                <section id="buffets-chauds" className="scroll-mt-40 md:scroll-mt-44 py-16 bg-white rounded-3xl mb-24 shadow-sm border border-neutral-100">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <SectionTitle title="Buffets Chauds" />
                        <BuffetChaudSection />
                    </div>
                </section>

                <div id="collectivites" className="scroll-mt-40 md:scroll-mt-44">
                    <SectionTitle title="Plats Uniques & Salad Bar" />
                </div>

                {/* SECTION COLLECTIVITÉS & SALAD BAR */}
                <div id="associatif" className="scroll-mt-40 md:scroll-mt-44 mb-32">
                    <CollectiviteSection />
                </div>

                <div id="boissons" className="scroll-mt-40 md:scroll-mt-44">
                    <SectionTitle title="Boissons & Service" />
                </div>

                {/* SECTION FORMULE BRASSERIE & BOISSONS */}
                <div className="bg-gradient-to-br from-neutral-900 via-neutral-950 to-black text-white rounded-3xl p-8 md:p-12 shadow-2xl mb-24 border border-[#D4AF37]/30 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                    <div className="relative z-10 max-w-4xl">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-xs uppercase tracking-widest font-bold mb-4">
                            <span>🍺</span> Formule Brasserie Zéro Gaspillage
                        </div>
                        <h2 className="text-3xl md:text-5xl font-serif text-white mb-4">
                            Service Bar & Boissons (Formule Brasserie)
                        </h2>
                        <p className="text-neutral-300 text-base md:text-lg font-light leading-relaxed mb-8">
                            Profitez pleinement de votre événement : nous gérons les boissons et le service de A à Z.
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                                <div className="text-2xl mb-3">❄️</div>
                                <h3 className="font-bold text-white text-base mb-2">Frigo professionnel fourni</h3>
                                <p className="text-xs text-neutral-300 leading-relaxed">
                                    Mise à disposition d&apos;un frigo vitré directement sur place pour garantir des boissons parfaitement fraîches.
                                </p>
                            </div>

                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                                <div className="text-2xl mb-3">🔄</div>
                                <h3 className="font-bold text-white text-base mb-2">Consommation au réel</h3>
                                <p className="text-xs text-neutral-300 leading-relaxed">
                                    Large sélection de bières, vins, softs et eaux. Reprise intégrale des invendus non entamés à la fin de l&apos;événement (aucun gaspillage, facturation au réel).
                                </p>
                            </div>

                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                                <div className="text-2xl mb-3">🤵</div>
                                <h3 className="font-bold text-white text-base mb-2">Service au bar & en salle</h3>
                                <p className="text-xs text-neutral-300 leading-relaxed">
                                    Barman / serveur dédié pour assurer le service tout au long de la réception : <strong className="text-[#D4AF37]">18,00 € / h HTVA</strong>.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-4">
                            <Link
                                href="/contact?boissons=oui"
                                className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 rounded-full bg-[#D4AF37] hover:bg-white text-black font-bold uppercase tracking-widest text-xs transition-all duration-300 shadow-lg shadow-[#D4AF37]/20"
                            >
                                Intégrer à ma demande de devis →
                            </Link>
                            <span className="text-xs text-neutral-400 italic">
                                Option activable d&apos;un simple clic dans notre configurateur de devis.
                            </span>
                        </div>
                    </div>
                </div>

                {/* BOTTOM LEGEND */}
                <div className="mt-20 border-t border-neutral-200 pt-16">
                    <div className="text-center mb-12 space-y-4 max-w-3xl mx-auto">
                        <p className="text-sm italic text-gray-500">
                            Tous les prix affichés sont exprimés Hors TVA. Le taux de TVA définitif (12% ou 21%) sera appliqué sur la facture finale en fonction des prestations de service choisies.
                        </p>
                        <p className="text-neutral-600 italic">
                            Tous nos plats peuvent contenir des traces d'autres allergènes. Reportez-vous à la légende ci-dessous :
                        </p>
                    </div>

                    <div className="text-center">
                        <p className="text-sm font-serif italic text-neutral-500 mb-6">Légende des allergènes :</p>
                        <div className="flex flex-wrap justify-center gap-8">
                            {Object.entries(ALLERGEN_ICONS).map(([key, data]) => (
                                <div key={key} className="flex flex-col items-center gap-2">
                                    <div className="h-6 flex items-center justify-center">
                                        {data.image ? (
                                            <div className="relative w-6 h-6">
                                                <Image
                                                    src={data.image}
                                                    alt={`Allergène ${data.label}`}
                                                    fill
                                                    className="object-contain"
                                                    sizes="24px"
                                                />
                                            </div>
                                        ) : (
                                            data.icon && <data.icon size={24} className="text-neutral-700" strokeWidth={1.5} />
                                        )}
                                    </div>
                                    <span className="text-neutral-700 text-xs font-medium">{data.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </main>
    );
}

function FormuleSection({ formule, index }: { formule: FormuleType, index: number }) {
    const isEven = index % 2 === 0;
    const isAssociatif = formule.tag === "Événements & Associations";
    const isBBQ = formule.tag === "BBQ & Feu de bois";

    // BBQ State
    const [selectedBBQ, setSelectedBBQ] = useState<BBQType>('classique');
    const currentBBQ = BBQ_OPTIONS[selectedBBQ];

    return (
        <motion.section
            id={isAssociatif ? "associatif" : isBBQ ? "bbq" : undefined}
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className={`flex flex-col ${isEven ? 'md:flex-row-reverse' : 'md:flex-row'} gap-12 items-start scroll-mt-40 md:scroll-mt-44
                ${isAssociatif ? 'py-12 px-6 md:px-12 bg-neutral-50 border border-[#D4AF37]/20 rounded-2xl' : ''}`}
        >
            {/* IMAGE SIDE */}
            <div className="w-full md:w-1/2 relative h-[280px] md:h-[500px] flex-shrink-0 overflow-hidden rounded-2xl shadow-xl">
                <Image
                    src={formule.image}
                    alt={`${formule.title} - Traiteur Compère`}
                    fill
                    className="object-cover transition-transform duration-700"
                    priority={index === 0}
                    sizes="(max-width: 768px) 100vw, 50vw"
                />
            </div>

            {/* CONTENT SIDE */}
            <div className="w-full md:w-1/2 flex-1 space-y-6 md:space-y-8 mt-6 md:mt-0 relative z-10">
                <div className="flex flex-col gap-2">
                    <span className="text-[#D4AF37] font-sans text-sm font-bold uppercase tracking-widest md:hidden">{formule.tag}</span>
                    <h2 className="text-3xl md:text-4xl font-serif text-black">
                        {isBBQ ? currentBBQ.label : formule.title}
                    </h2>
                    {isAssociatif && (
                        <div className="inline-block bg-[#D4AF37]/10 text-[#D4AF37] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider w-fit">
                            Livraison Seule
                        </div>
                    )}
                </div>
                <div className="w-20 h-1 bg-neutral-300" />

                <p className="text-gray-600 leading-relaxed text-lg">
                    {isBBQ ? currentBBQ.description : formule.description}
                </p>

                {/* --- DYNAMIC BBQ SELECTOR --- */}
                {isBBQ && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {Object.entries(BBQ_OPTIONS).map(([key, data]) => {
                            const isSelected = selectedBBQ === key;
                            return (
                                <button
                                    type="button"
                                    key={key}
                                    onClick={() => setSelectedBBQ(key as BBQType)}
                                    className={`px-3 py-3 rounded-lg text-xs sm:text-sm font-bold tracking-wider uppercase transition-all duration-300 border flex flex-col items-center justify-center text-center gap-1 cursor-pointer
                                        ${isSelected
                                            ? 'bg-black text-[#D4AF37] border-black shadow-lg sm:scale-105'
                                            : 'bg-white text-neutral-600 border-neutral-200 hover:border-[#D4AF37] hover:text-black hover:bg-neutral-50'
                                        }
                                    `}
                                >
                                    <Flame size={16} className={isSelected ? 'text-[#D4AF37]' : 'text-neutral-400'} aria-hidden="true" />
                                    {data.label}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* COMPOSITION */}
                <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border-l-4 border-neutral-300">
                    <h3 className="font-bold text-gray-900 mb-4 uppercase tracking-wide text-sm">
                        {isAssociatif ? "Choix du Plat Unique" : "Composition"}
                    </h3>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-4">
                        {(isBBQ ? currentBBQ.composition : formule.items).map((item: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-neutral-700">
                                <Check size={16} className="text-[#D4AF37] flex-shrink-0 mt-1" strokeWidth={3} />
                                <span className="text-sm leading-relaxed">{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {formule.tag === "BBQ & Feu de bois" && (
                    <div className="mt-4 mb-2">
                        <AllergenLink section="bbq" />
                    </div>
                )}

                {/* PRICING LOGIC */}
                <div className="mt-4">
                    <PricingBlock
                        price={formule.price}
                        tag={formule.tag}
                        selectedBBQ={selectedBBQ}
                    />
                </div>
            </div>
        </motion.section>
    );
}

function PricingBlock({ price, tag, selectedBBQ }: { price: string, tag: string, selectedBBQ?: BBQType }) {
    const [withService, setWithService] = useState(false);

    // If it's the BBQ menu, show the specific options with dynamic prices
    if (tag === "BBQ & Feu de bois" && selectedBBQ) {
        const data = BBQ_OPTIONS[selectedBBQ];
        const menuParam = `bbq_${selectedBBQ}`;

        const getDisplayPrice = (priceStr: string, addService: boolean) => {
            if (priceStr.toLowerCase().includes("devis")) return priceStr;
            if (!addService) return priceStr;
            const val = parseFloat(priceStr.replace(/[^0-9,.]/g, '').replace(',', '.'));
            if (isNaN(val)) return priceStr;
            const newVal = val + 2.5;
            const formattedVal = Number.isInteger(newVal) ? newVal.toString() : newVal.toFixed(2).replace('.', ',');
            return `${formattedVal}€`;
        };

        return (
            <div className="flex flex-col mt-4">
                {/* Toggle Service */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
                    <div>
                        <span className="block text-sm font-bold text-neutral-800 uppercase tracking-wider">Option Service</span>
                        <span className="block text-xs text-neutral-500 mt-0.5">Maîtres du feu, découpe & service à table</span>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap bg-neutral-200/60 p-1 rounded-xl w-full sm:w-fit border border-neutral-200/40 gap-1 sm:gap-0">
                        <button
                            onClick={() => setWithService(false)}
                            className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-center transition-all duration-300 ${!withService ? 'bg-white text-black shadow' : 'text-neutral-500 hover:text-black'}`}
                        >
                            Sans service
                        </button>
                        <button
                            onClick={() => setWithService(true)}
                            className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-center transition-all duration-300 ${withService ? 'bg-black text-[#D4AF37] shadow' : 'text-neutral-500 hover:text-black'}`}
                        >
                            Avec service (+2,5€/pers)
                        </button>
                    </div>
                </div>

                {/* Tiers Grid */}
                <div className="flex flex-wrap gap-4">
                    {data.tiers.map((tier, idx) => {
                        const isHighlighted = idx === 1; // Highlight the second tier (30 à 90 or 25 à 180)
                        const displayPrice = getDisplayPrice(tier.price, withService);
                        const contactUrl = `/contact?menu=${menuParam}&convives=${encodeURIComponent(tier.count)}${withService ? '&service=oui' : ''}`;

                        if (isHighlighted) {
                            return (
                                <Link
                                    key={idx}
                                    href={contactUrl}
                                    className="flex-1 min-w-[140px] bg-black p-4 rounded-xl text-center shadow-lg transform hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-center cursor-pointer relative overflow-hidden sm:scale-105"
                                >
                                    <div className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]" />
                                    <p className="text-xs font-bold text-[#D4AF37] mb-1 uppercase tracking-wider">{tier.count}</p>
                                    <p className="text-xl font-bold text-white font-serif">{displayPrice} {displayPrice.includes('€') && <span className="text-xs font-sans text-neutral-300 font-normal ml-1">HTVA</span>}</p>
                                </Link>
                            );
                        } else {
                            return (
                                <Link
                                    key={idx}
                                    href={contactUrl}
                                    className="flex-1 min-w-[140px] bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                                >
                                    <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">{tier.count}</p>
                                    <p className="text-xl font-bold text-neutral-800 font-serif">{displayPrice} {displayPrice.includes('€') && <span className="text-xs font-sans text-neutral-500 font-normal ml-1">HTVA</span>}</p>
                                </Link>
                            );
                        }
                    })}
                </div>
            </div>
        );
    }

    // Logic for Associations
    if (tag === "Événements & Associations") {
        return (
            <div className="flex flex-col sm:flex-row gap-4 mt-8">
                {/* Option 1: < 50 */}
                <Link
                    href="/contact?menu=plat_unique&convives=moins_50"
                    className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                >
                    <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Moins de 50 pers.</p>
                    <p className="text-xl font-bold text-neutral-800 font-serif">1 Plat Unique</p>
                </Link>

                {/* Option 2: 50 - 100 */}
                <Link
                    href="/contact?menu=plat_unique&convives=50_100"
                    className="flex-1 bg-black p-4 rounded-xl text-center shadow-lg transform hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-center cursor-pointer relative overflow-hidden sm:scale-105"
                >
                    <div className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]" />
                    <p className="text-xs font-bold text-[#D4AF37] mb-1 uppercase tracking-wider">50 à 100 pers.</p>
                    <p className="text-2xl font-bold text-white font-serif">1 Plat Unique</p>
                </Link>

                {/* Option 3: > 100 */}
                <Link
                    href="/contact?menu=plat_unique&convives=plus_100"
                    className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                >
                    <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Plus de 100 pers.</p>
                    <p className="text-xl font-bold text-neutral-800 font-serif">1 Plat Unique</p>
                </Link>
            </div>
        );
    }



    // Logic for Gala (Banquet & Mariage)
    if (tag === "Banquet & Mariage") {
        return (
            <div className="flex flex-col sm:flex-row gap-4 mt-8">
                <Link
                    href="/contact?menu=gala&count=4&convives=Moins de 40"
                    className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                >
                    <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Moins de 40 pers.</p>
                    <p className="text-xl font-bold text-neutral-800 font-serif">4 Choix à composer</p>
                </Link>

                <Link
                    href="/contact?menu=gala&count=5&convives=40 et plus"
                    className="flex-1 bg-black p-4 rounded-xl text-center shadow-lg transform hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-center cursor-pointer relative overflow-hidden sm:scale-105"
                >
                    <div className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]" />
                    <p className="text-xs font-bold text-[#D4AF37] mb-1 uppercase tracking-wider">40 pers. et plus</p>
                    <p className="text-2xl font-bold text-white font-serif">5 Choix à composer</p>
                </Link>
            </div>
        );
    }

    // Check if price contains a number
    const hasPrice = /\d/.test(price);

    return (
        <div className="flex flex-col sm:flex-row gap-4 mt-8">
            {/* < 20 */}
            <Link
                href="/contact?convives=Moins de 20"
                className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
            >
                <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Moins de 20 pers.</p>
                <p className="text-xl font-bold text-neutral-800 font-serif">Sur devis</p>
            </Link>

            {/* 20 - 100 */}
            <Link
                href="/contact"
                className="flex-1 bg-black p-4 rounded-xl text-center shadow-lg transform hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-center cursor-pointer relative overflow-hidden sm:scale-105"
            >
                <div className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]" />
                <p className="text-xs font-bold text-[#D4AF37] mb-1 uppercase tracking-wider">20 à 100 pers.</p>
                <p className="text-2xl font-bold text-white font-serif">{hasPrice ? price : "Sur devis"} {hasPrice && <span className="text-xs font-sans text-neutral-300 font-normal ml-1">HTVA</span>}</p>
            </Link>

            {/* > 100 */}
            <Link
                href="/contact?convives=Plus de 100"
                className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
            >
                <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Plus de 100 pers.</p>
                <p className="text-xl font-bold text-neutral-800 font-serif">Sur devis</p>
            </Link>
        </div>
    );
}

// --- SALAD BAR & BOWLS DATA ---
export interface SaladBowlItem {
    name: string;
    price: number;
    desc: string;
}

export const SALADS_BOWLS_DATA: SaladBowlItem[] = [
    {
        name: "La Buddha Bowl Maison",
        price: 10.50,
        desc: "Riz complet, lentilles corail, patate douce au cumin, chou rouge mariné, carottes à l'orange, avocat, pois chiches"
    },
    {
        name: "La Jardinière du Compère",
        price: 13.00,
        desc: "Boulgour aux herbes, chèvre frais, betterave rôtie, noix, pomme verte, roquette, miel-balsamique, parmesan"
    },
    {
        name: "La Fraîcheur Méditerranéenne",
        price: 14.50,
        desc: "Mesclun, poulet grillé, tomates confites, concombre, radis, quinoa, feta, graines de courge, vinaigrette citron"
    },
    {
        name: "La César Revisitée du Compère",
        price: 16.00,
        desc: "Romaine, poulet rôti, lardons fumés, parmesan, croûtons à l'ail, œuf mollet, sauce César maison"
    },
    {
        name: "La Caprese du Compère",
        price: 18.00,
        desc: "Orecchiette, mozzarella di bufala, tomates anciennes, roquette, pesto maison, olives taggiasche, tomates séchées, pignons"
    },
    {
        name: "La Compère Campagnarde",
        price: 21.00,
        desc: "Mesclun, magret fumé, lardons fermiers, jambon cru d'Ardenne, œuf poché, grenailles tièdes, oignons confits, croûtons"
    },
    {
        name: "La Power Bowl",
        price: 22.50,
        desc: "Filet de bœuf émincé ou saumon grillé, œuf dur, edamame, pois chiches paprika, quinoa, épinards, avocat, chia"
    },
    {
        name: "La Nordique",
        price: 25.00,
        desc: "Saumon fumé, crevettes grises, œuf dur, avocat, grenailles tièdes, concombre, jeunes pousses, câpres, oignons rouges"
    }
];

function CollectiviteSection() {
    const [activeCollectiviteTab, setActiveCollectiviteTab] = useState<'chaud' | 'salad_bar'>('chaud');

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Colonne Gauche : Onglets & Infos */}
            <div className="lg:col-span-5 space-y-8">
                {/* Navigation des onglets (Style standard identique aux Buffets Froids) */}
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveCollectiviteTab('chaud')}
                        className={`px-4 py-3 rounded-lg text-xs md:text-sm font-bold tracking-wider uppercase transition-all duration-300 w-full border flex flex-col items-center justify-center text-center gap-1 cursor-pointer ${activeCollectiviteTab === 'chaud'
                            ? "bg-black text-[#D4AF37] border-black shadow-lg sm:scale-105"
                            : "bg-white text-neutral-500 border-neutral-200 hover:border-[#D4AF37] hover:text-black hover:bg-neutral-50"
                            }`}
                    >
                        Plats Uniques Chauds
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveCollectiviteTab('salad_bar')}
                        className={`px-4 py-3 rounded-lg text-xs md:text-sm font-bold tracking-wider uppercase transition-all duration-300 w-full border flex flex-col items-center justify-center text-center gap-1 cursor-pointer ${activeCollectiviteTab === 'salad_bar'
                            ? "bg-black text-[#D4AF37] border-black shadow-lg sm:scale-105"
                            : "bg-white text-neutral-500 border-neutral-200 hover:border-[#D4AF37] hover:text-black hover:bg-neutral-50"
                            }`}
                    >
                        Salad Bar & Bowls
                    </button>
                </div>

                {/* Contenu Dynamique Volet 1 : Plats Uniques Chauds */}
                {activeCollectiviteTab === 'chaud' ? (
                    <div className="animate-fade-in space-y-6">
                        <div>
                            <h3 className="text-2xl font-bold text-neutral-800 mb-2">Plats Uniques Chauds</h3>
                            <p className="text-neutral-600 mb-4 leading-relaxed text-sm">
                                Des plats mijotés, généreux et réconfortants, pensés spécialement pour les grands groupes, les clubs sportifs et les associations. La convivialité au meilleur prix avec un plat unique pour tous.
                            </p>
                            <div className="mb-6">
                                <span className="inline-block bg-neutral-100 text-neutral-700 px-4 py-2 rounded-lg font-bold text-xs tracking-widest border border-neutral-200">
                                    De 8,00€ à 14,00€ HTVA / personne
                                </span>
                            </div>
                        </div>

                        <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-100 mb-8">
                            <h4 className="text-sm font-bold text-black uppercase tracking-widest mb-4">
                                Nos Propositions Phares (21 plats au choix)
                            </h4>
                            <ul className="grid grid-cols-1 gap-3">
                                <li className="flex items-start gap-3 text-neutral-700 text-sm">
                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                    <span>Carbonnade flamande, purée et compote de pomme</span>
                                </li>
                                <li className="flex items-start gap-3 text-neutral-700 text-sm">
                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                    <span>Lasagnes artisanales (Bœuf, Saumon, Légumes du soleil)</span>
                                </li>
                                <li className="flex items-start gap-3 text-neutral-700 text-sm">
                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                    <span>Boulettes maison (Sauce tomate, liégeoise ou chasseur)</span>
                                </li>
                                <li className="flex items-start gap-3 text-neutral-700 text-sm">
                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                    <span>Blanquette de veau à l&apos;ancienne, tartiflette, potées...</span>
                                </li>
                            </ul>
                        </div>

                        <AllergenLink section="collectivite" />

                        {/* Boutons d'action Devis / Convives */}
                        <div className="flex flex-wrap gap-4 mt-8">
                            <Link
                                href="/contact?menu=collectivite_chaud&convives=Moins de 30"
                                className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                            >
                                <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Moins de 30 pers.</p>
                                <p className="text-xl font-bold text-neutral-800 font-serif">+10%</p>
                            </Link>

                            <Link
                                href="/contact?menu=collectivite_chaud&convives=30 à 100"
                                className="flex-1 bg-black p-4 rounded-xl text-center shadow-lg transform hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-center cursor-pointer relative overflow-hidden sm:scale-105"
                            >
                                <div className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]" />
                                <p className="text-xs font-bold text-[#D4AF37] mb-1 uppercase tracking-wider">30 à 100 pers.</p>
                                <p className="text-xl font-bold text-white font-serif">Demander un devis</p>
                            </Link>

                            <Link
                                href="/contact?menu=collectivite_chaud&convives=Plus de 100"
                                className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                            >
                                <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Plus de 100 pers.</p>
                                <p className="text-xl font-bold text-neutral-800 font-serif">Dégressif</p>
                            </Link>
                        </div>
                    </div>
                ) : (
                    /* Contenu Dynamique Volet 2 : Salad Bar & Bowls Fraîcheur */
                    <div className="animate-fade-in space-y-6">
                        <div>
                            <h3 className="text-2xl font-bold text-neutral-800 mb-2">Salad Bar & Bowls Fraîcheur</h3>
                            <p className="text-neutral-600 mb-4 leading-relaxed text-sm">
                                Une sélection complète de salades repas et bowls gourmands préparés maison avec des produits frais, sains et colorés. Idéal pour vos déjeuners d&apos;entreprise, séminaires, clubs et buffets fraîcheur.
                            </p>
                            <div className="space-y-2 mb-6">
                                <div className="inline-block bg-neutral-100 text-neutral-700 px-4 py-2 rounded-lg font-bold text-xs tracking-widest border border-neutral-200">
                                    Dès 10,50€ HTVA / personne
                                </div>
                                <p className="text-xs text-[#8A6D1F] bg-[#D4AF37]/10 border border-[#D4AF37]/30 p-2.5 rounded-xl font-medium leading-relaxed">
                                    ℹ️ Tarif de référence (25 à 150 pers.) – <strong>Minimum 6 portions par référence sélectionnée.</strong>
                                </p>
                            </div>
                        </div>

                        <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-100 mb-8">
                            <h4 className="text-sm font-bold text-black uppercase tracking-widest mb-4">
                                Aperçu des Recettes Signatures (8 au choix)
                            </h4>
                            <ul className="grid grid-cols-1 gap-3">
                                <li className="flex items-start gap-3 text-neutral-700 text-sm">
                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                    <span><strong>La Buddha Bowl Maison</strong> (10,50€) – Riz complet, lentilles, patate douce, avocat...</span>
                                </li>
                                <li className="flex items-start gap-3 text-neutral-700 text-sm">
                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                    <span><strong>La César Revisitée</strong> (16,00€) – Poulet rôti, parmesan, œuf mollet, croûtons...</span>
                                </li>
                                <li className="flex items-start gap-3 text-neutral-700 text-sm">
                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                    <span><strong>La Caprese du Compère</strong> (18,00€) – Orecchiette, mozzarella di bufala, pesto...</span>
                                </li>
                                <li className="flex items-start gap-3 text-neutral-700 text-sm">
                                    <span className="text-[#D4AF37] font-bold mt-0.5">✓</span>
                                    <span><strong>La Nordique, Méditerranéenne, Campagnarde...</strong> (Dès 13,00€)</span>
                                </li>
                            </ul>
                        </div>

                        <AllergenLink section="collectivite" />

                        {/* Boutons d'action Devis / Convives */}
                        <div className="flex flex-wrap gap-4 mt-8">
                            <Link
                                href="/contact?menu=collectivite_saladbar&convives=Moins de 30"
                                className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                            >
                                <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Moins de 30 pers.</p>
                                <p className="text-xl font-bold text-neutral-800 font-serif">+10%</p>
                            </Link>

                            <Link
                                href="/contact?menu=collectivite_saladbar&convives=30 à 100"
                                className="flex-1 bg-black p-4 rounded-xl text-center shadow-lg transform hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-center cursor-pointer relative overflow-hidden sm:scale-105"
                            >
                                <div className="absolute top-0 left-0 w-full h-1 bg-[#D4AF37]" />
                                <p className="text-xs font-bold text-[#D4AF37] mb-1 uppercase tracking-wider">30 à 100 pers.</p>
                                <p className="text-xl font-bold text-white font-serif">Demander un devis</p>
                            </Link>

                            <Link
                                href="/contact?menu=collectivite_saladbar&convives=Plus de 100"
                                className="flex-1 bg-neutral-50 p-4 rounded-xl text-center border border-neutral-200 hover:border-black hover:shadow-md transition-all duration-300 group flex flex-col justify-center cursor-pointer hover:-translate-y-0.5"
                            >
                                <p className="text-xs font-bold text-neutral-500 mb-1 uppercase tracking-wider group-hover:text-black transition-colors">Plus de 100 pers.</p>
                                <p className="text-xl font-bold text-neutral-800 font-serif">Dégressif</p>
                            </Link>
                        </div>
                    </div>
                )}
            </div>

            {/* Colonne Droite : Image Dynamique */}
            <div className="lg:col-span-7 h-[300px] sm:h-[420px] lg:h-[520px] relative rounded-3xl overflow-hidden shadow-2xl animate-fade-in">
                <Image
                    src={activeCollectiviteTab === 'chaud'
                        ? "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=2069&auto=format&fit=crop"
                        : "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=2070&auto=format&fit=crop"
                    }
                    alt={activeCollectiviteTab === 'chaud' ? "Plats Uniques Chauds - Traiteur Compère" : "Salad Bar & Bowls Fraîcheur - Traiteur Compère"}
                    fill
                    className="object-cover transition-all duration-500"
                    sizes="(max-width: 1024px) 100vw, 58vw"
                />
            </div>
        </div>
    );
}
