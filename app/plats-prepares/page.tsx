"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarDays, Clock, CreditCard, Gift, UtensilsCrossed, ShoppingCart, X, Plus, Minus, Check, Sparkles, ArrowRight, ChefHat } from "lucide-react";

import { MENU_DATA, isPlatVisible } from "../data/plats-prepares";
import { useCart, CartItem } from "../hooks/useCart";

const REASSURANCE_PILLS = [
    {
        icon: ChefHat,
        label: "Fait maison à l'atelier",
    },
    {
        icon: Clock,
        label: "Commande J-2 (Lun, Mer, Ven)",
    },
    {
        icon: Gift,
        label: "10 plats achetés = le 11e offert",
    },
];

export default function PlatsPrepares() {
    const { addToCart } = useCart();
    
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' } | null>(null);

    useEffect(() => {
        const handleCartCleaned = () => {
            setToast({ message: "Certains plats de votre panier ne sont plus disponibles dans les délais et ont été retirés.", type: 'warning' });
            setTimeout(() => setToast(null), 5000);
        };
        window.addEventListener('cart-cleaned', handleCartCleaned);
        return () => window.removeEventListener('cart-cleaned', handleCartCleaned);
    }, []);

    // 1. Logique de visibilité
    const isVisible = isPlatVisible;

    // Afficher 4 semaines à la fois :
    // - Semaine 4 d'octobre + Semaines 1 à 3 de novembre actuellement
    // - Semaines 1 à 4 de novembre dès que la semaine d'octobre est passée
    const displayedWeeks = useMemo(() => {
        const isOctobrePast = !MENU_DATA[0].days.some(dayItem => isVisible(dayItem.day, MENU_DATA[0].id));
        if (isOctobrePast && MENU_DATA.length > 4) {
            return MENU_DATA.slice(1, 5);
        }
        return MENU_DATA.slice(0, 4);
    }, [isVisible]);

    const firstAvailableWeek = displayedWeeks.find(menu =>
        menu.days.some(dayItem => isVisible(dayItem.day, menu.id))
    )?.id || displayedWeeks[0].id;

    const hasAnyAvailableMeal = useMemo(
        () => displayedWeeks.some(menu => menu.days.some(dayItem => isVisible(dayItem.day, menu.id))),
        [displayedWeeks, isVisible]
    );

    const [activeTab, setActiveTab] = useState(firstAvailableWeek);

    // ETAT MODALE D'AJOUT
    const [selectedMeal, setSelectedMeal] = useState<{ weekId: string, day: string } | null>(null);
    const [quantitePlat, setQuantitePlat] = useState(1);
    const [soupes, setSoupes] = useState<Record<string, number>>({});

    useEffect(() => {
        if (!selectedMeal) {
            document.body.style.overflow = "";
            return;
        }
        document.body.style.overflow = "hidden";
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setSelectedMeal(null);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [selectedMeal]);

    const handleOpenModal = (weekId: string, day: string, menuSoups: string[]) => {
        setSelectedMeal({ weekId, day });
        setQuantitePlat(1);
        const initialSoupes: Record<string, number> = {};
        menuSoups.forEach(s => initialSoupes[s] = 0);
        setSoupes(initialSoupes);
    };

    const totalSoupes = Object.values(soupes).reduce((a, b) => a + b, 0);

    const handleUpdatePlatQty = (delta: number) => {
        setQuantitePlat(prev => {
            const newVal = Math.max(1, prev + delta);
            if (newVal < totalSoupes) {
                let toRemove = totalSoupes - newVal;
                const newSoupes = { ...soupes };
                for (const s in newSoupes) {
                    if (newSoupes[s] > 0 && toRemove > 0) {
                        const reduction = Math.min(newSoupes[s], toRemove);
                        newSoupes[s] -= reduction;
                        toRemove -= reduction;
                    }
                }
                setSoupes(newSoupes);
            }
            return newVal;
        });
    };

    const handleUpdateSoupeQty = (soupe: string, delta: number) => {
        setSoupes(prev => {
            const current = prev[soupe] || 0;
            const newVal = Math.max(0, current + delta);
            const newTotal = totalSoupes - current + newVal;
            if (newTotal > quantitePlat) return prev;
            return { ...prev, [soupe]: newVal };
        });
    };

    const handleAddToCart = () => {
        if (!selectedMeal) return;
        const week = MENU_DATA.find(m => m.id === selectedMeal.weekId);
        const dayData = week?.days.find(d => d.day === selectedMeal.day);
        if (!week || !dayData) return;

        const pricePlat = parseFloat(dayData.price.replace(',', '.').replace(' €', ''));
        const priceSoupe = 4;
        const item: CartItem = {
            id: `${week.id}-${dayData.day.toLowerCase()}`,
            semaineId: week.id,
            jour: dayData.day.toLowerCase(),
            nomPlat: dayData.meal,
            prixUnitairePlat: pricePlat,
            quantitePlat: quantitePlat,
            soupes: soupes,
            prixUnitaireSoupe: priceSoupe,
            prixTotalLigne: (pricePlat * quantitePlat) + (totalSoupes * priceSoupe)
        };
        addToCart(item);
        setSelectedMeal(null);
        setToast({ 
            message: `${quantitePlat}x "${dayData.meal}" ajouté${quantitePlat > 1 ? 's' : ''} au panier !`, 
            type: 'success' 
        });
        setTimeout(() => setToast(null), 3500);
        window.dispatchEvent(new Event('open-cart-drawer'));
    };

    return (
        <main className="min-h-screen bg-gray-50 pb-16 sm:pb-24 relative overflow-x-hidden">
            {/* Toast Notification */}
            <AnimatePresence>
                {toast && (
                    <motion.div
                        initial={{ opacity: 0, y: -40, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -40, scale: 0.95 }}
                        className={`fixed top-36 sm:top-40 left-1/2 -translate-x-1/2 z-[80] text-white px-5 py-3 rounded-full shadow-2xl text-sm font-medium flex items-center gap-3 backdrop-blur-md border ${
                            toast.type === 'success' 
                                ? 'bg-neutral-900/95 border-[#D4AF37]/40 text-white' 
                                : 'bg-red-600/95 border-red-500 text-white'
                        }`}
                    >
                        {toast.type === 'success' ? (
                            <span className="w-5 h-5 rounded-full bg-[#D4AF37] flex items-center justify-center text-black">
                                <Check size={13} strokeWidth={3} />
                            </span>
                        ) : (
                            <UtensilsCrossed size={18} />
                        )}
                        <span className="max-w-xs md:max-w-md truncate">{toast.message}</span>
                        <button 
                            onClick={() => setToast(null)} 
                            className="ml-1 opacity-70 hover:opacity-100 transition-opacity p-0.5 rounded-full hover:bg-white/10"
                            aria-label="Fermer la notification"
                        >
                            <X size={15} />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Modal / Overlay de sélection de plat */}
            <AnimatePresence>
                {selectedMeal && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedMeal(null)}
                            className="fixed inset-0 bg-black/60 z-[70] backdrop-blur-sm"
                            aria-hidden="true"
                        />
                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Sélection des portions"
                            initial={{ opacity: 0, y: 100, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 100, scale: 0.95 }}
                            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg bg-white rounded-3xl z-[75] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            {(() => {
                                const week = MENU_DATA.find(m => m.id === selectedMeal.weekId);
                                const dayData = week?.days.find(d => d.day === selectedMeal.day);
                                if (!week || !dayData) return null;

                                return (
                                    <>
                                        <div className="p-6 md:p-8 border-b border-neutral-100 relative">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedMeal(null)}
                                                aria-label="Fermer la fenêtre"
                                                className="absolute top-4 right-4 min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center text-neutral-500 hover:text-black bg-neutral-100 hover:bg-neutral-200 rounded-full transition-colors cursor-pointer"
                                            >
                                                <X size={20} aria-hidden="true" />
                                            </button>
                                            <span className="text-xs font-bold text-[#927116] uppercase tracking-widest bg-[#D4AF37]/15 px-3 py-1 rounded-full">
                                                {dayData.date.charAt(0).toUpperCase() + dayData.date.slice(1).replace(/ 2026$/, '')}
                                            </span>
                                            <h3 className="text-2xl font-serif text-black mt-4 pr-12 leading-tight">
                                                {dayData.meal}
                                            </h3>
                                            <p className="text-neutral-500 font-medium mt-2">{dayData.price}</p>
                                        </div>

                                        <div className="p-6 md:p-8 flex-1 overflow-y-auto space-y-8 bg-neutral-50">
                                            {/* Quantité Plat */}
                                            <div className="bg-white p-5 rounded-2xl shadow-sm border border-neutral-100">
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <h4 className="font-bold text-neutral-900">Quantité</h4>
                                                        <p className="text-xs text-neutral-500 mt-1">Nombre de portions</p>
                                                    </div>
                                                    <div className="flex items-center gap-4 bg-neutral-50 rounded-xl p-1 border border-neutral-200">
                                                        <button 
                                                            type="button"
                                                            onClick={() => handleUpdatePlatQty(-1)}
                                                            aria-label="Diminuer le nombre de portions"
                                                            className="w-10 h-10 flex items-center justify-center rounded-lg bg-white shadow-sm text-neutral-600 hover:text-black disabled:opacity-50"
                                                            disabled={quantitePlat <= 1}
                                                        >
                                                            <Minus size={18} aria-hidden="true" />
                                                        </button>
                                                        <span className="w-6 text-center font-bold text-lg">{quantitePlat}</span>
                                                        <button 
                                                            type="button"
                                                            onClick={() => handleUpdatePlatQty(1)}
                                                            aria-label="Augmenter le nombre de portions"
                                                            className="w-10 h-10 flex items-center justify-center rounded-lg bg-white shadow-sm text-neutral-600 hover:text-black"
                                                        >
                                                            <Plus size={18} aria-hidden="true" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Soupes */}
                                            {quantitePlat > 0 && week.soups.length > 0 && (
                                                <div className="bg-white p-5 rounded-2xl shadow-sm border border-neutral-100">
                                                    <div className="mb-4">
                                                        <h4 className="font-bold text-neutral-900 flex items-center gap-2">
                                                            <UtensilsCrossed size={16} className="text-[#D4AF37]" aria-hidden="true" />
                                                            Accompagner d&apos;un potage ?
                                                        </h4>
                                                        <p className="text-xs text-neutral-500 mt-1">4,00€/pc - Max {quantitePlat} potage(s) pour cette sélection.</p>
                                                    </div>
                                                    
                                                    <div className="space-y-3">
                                                        {week.soups.map(soupe => (
                                                            <div key={soupe} className="flex justify-between items-center p-3 rounded-xl hover:bg-neutral-50 transition-colors border border-transparent hover:border-neutral-100">
                                                                <span className="text-sm font-medium text-neutral-700">{soupe}</span>
                                                                <div className="flex items-center gap-3">
                                                                    <button 
                                                                        type="button"
                                                                        onClick={() => handleUpdateSoupeQty(soupe, -1)}
                                                                        aria-label={`Retirer un potage ${soupe}`}
                                                                        className="w-8 h-8 flex items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:text-black hover:bg-neutral-200 disabled:opacity-50"
                                                                        disabled={(soupes[soupe] || 0) <= 0}
                                                                    >
                                                                        <Minus size={14} aria-hidden="true" />
                                                                    </button>
                                                                    <span className="w-4 text-center font-bold text-sm">{soupes[soupe] || 0}</span>
                                                                    <button 
                                                                        type="button"
                                                                        onClick={() => handleUpdateSoupeQty(soupe, 1)}
                                                                        aria-label={`Ajouter un potage ${soupe}`}
                                                                        className="w-8 h-8 flex items-center justify-center rounded-full bg-neutral-100 text-neutral-600 hover:text-black hover:bg-neutral-200 disabled:opacity-50"
                                                                        disabled={totalSoupes >= quantitePlat}
                                                                    >
                                                                        <Plus size={14} aria-hidden="true" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="p-6 md:p-8 bg-white border-t border-neutral-100">
                                            <button 
                                                onClick={handleAddToCart}
                                                className="w-full bg-black text-white font-bold py-4 rounded-xl flex justify-center items-center gap-2 hover:bg-[#D4AF37] transition-colors"
                                            >
                                                <ShoppingCart size={20} />
                                                Ajouter au panier - {((parseFloat(dayData.price.replace(',', '.').replace(' €', '')) * quantitePlat) + (totalSoupes * 4)).toLocaleString('fr-BE')} €
                                            </button>
                                        </div>
                                    </>
                                );
                            })()}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* HERO SECTION COMPACT */}
            <section className="relative min-h-[340px] sm:min-h-[420px] md:h-[50vh] md:min-h-[440px] flex items-center justify-center pt-40 sm:pt-44 md:pt-44 pb-16 sm:pb-20">
                <div className="absolute inset-0">
                    <Image
                        src="https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=2070&auto=format&fit=crop"
                        alt="Plats préparés maison de saison - Traiteur Compère"
                        fill
                        className="object-cover"
                        priority
                        sizes="100vw"
                    />
                    <div className="absolute inset-0 bg-black/60" />
                </div>

                <div className="relative z-10 text-center px-3.5 sm:px-6 max-w-4xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7 }}
                    >
                        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-serif text-white mb-3 sm:mb-4 leading-tight">
                            Plats préparés maison : <br className="hidden md:block" />
                            <span className="text-[#D4AF37]">Commande &amp; menu du mois</span>
                        </h1>
                        <p className="text-base sm:text-lg md:text-xl text-neutral-200 font-light tracking-wide">
                            Des saveurs maison, à votre table, chaque jour.
                        </p>
                    </motion.div>
                </div>
            </section>

            <div className="max-w-[1320px] mx-auto px-3.5 sm:px-6 lg:px-8 -mt-10 sm:-mt-14 relative z-20 space-y-10 sm:space-y-14 md:space-y-16">
                {/* INTRO COMPACTE + 3 PILULES DE RÉASSURANCE */}
                <div>
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 0.5 }}
                        className="bg-white rounded-3xl p-4 sm:p-7 md:p-9 shadow-xl border border-neutral-100"
                    >
                        <p className="text-neutral-700 text-sm sm:text-base md:text-lg leading-snug sm:leading-relaxed text-left md:text-center max-w-4xl mx-auto">
                            Cuisinés avec passion dans notre atelier de Saint-Georges-sur-Meuse selon un savoir-faire de plus de deux siècles, nos plats mijotés du terroir et potages maison sont prêts à réchauffer — pour savourer chaque jour des repas sains en famille ou entre collègues, sans passer des heures aux fourneaux.
                        </p>
                    </motion.div>

                    {/* Barre de 3 pilules de réassurance */}
                    <div
                        aria-label="Points clés des plats préparés"
                        className="pt-3.5 sm:pt-4 grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center justify-center gap-2 sm:gap-2.5"
                    >
                        {REASSURANCE_PILLS.map((pill, idx) => {
                            const IconComponent = pill.icon;
                            return (
                                <div
                                    key={pill.label}
                                    className={`bg-white/95 border border-[#D4AF37]/35 rounded-xl sm:rounded-full px-3 py-2 sm:px-4 sm:py-1.5 text-[11px] sm:text-xs font-medium text-neutral-800 shadow-2xs flex items-center justify-center sm:justify-start gap-1.5 leading-tight text-center sm:text-left ${
                                        idx === 2 ? "col-span-2 sm:col-span-1" : ""
                                    }`}
                                >
                                    <IconComponent size={13} className="text-[#927116] shrink-0" aria-hidden="true" />
                                    <span>{pill.label}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* MENU DU MOIS (DÈS LE 1ER SCROLL) */}
                <section aria-labelledby="heading-menu-mois">
                    <div className="text-center mb-6 sm:mb-10">
                        <h2 id="heading-menu-mois" className="text-3xl sm:text-4xl md:text-5xl font-serif text-neutral-900 mb-3 sm:mb-4">
                            Le Menu du Mois
                        </h2>
                        <div className="w-16 h-1 bg-[#D4AF37] mx-auto rounded-full mb-5 sm:mb-7"></div>

                        {/* Notice Potage */}
                        <div className="inline-block bg-[#D4AF37]/10 border border-[#D4AF37]/30 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-2xl sm:rounded-full">
                            <p className="text-[#8c7322] font-semibold text-xs sm:text-sm md:text-base leading-snug">
                                🥣 <span className="uppercase tracking-wider">Potage maison : 4,00 €</span> <span className="font-normal">(disponible tout au long de la semaine en accompagnement de votre plat).</span>
                            </p>
                        </div>
                    </div>

                    {/* Menu Tabs ou Pause Saisonnière Fêtes */}
                    {!hasAnyAvailableMeal ? (
                        <div className="bg-white rounded-3xl shadow-xl border border-[#D4AF37]/40 p-4 sm:p-10 md:p-14 text-center max-w-4xl mx-auto relative overflow-hidden">
                            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-3xl" />
                            <div className="relative z-10 space-y-4 sm:space-y-6 py-2 sm:py-0">
                                <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-[#FAF6EB] border border-[#D4AF37]/40 text-[#927116] text-[11px] sm:text-xs font-bold uppercase tracking-widest">
                                    <Sparkles size={14} className="text-[#D4AF37]" aria-hidden="true" />
                                    <span>Pause Saisonnière • Période des Fêtes</span>
                                </div>

                                <h3 className="text-2xl sm:text-3xl md:text-4xl font-serif text-black leading-snug">
                                    Nos plats préparés de la semaine font une pause pour les Fêtes de fin d&apos;année
                                </h3>

                                <p className="text-neutral-600 text-sm sm:text-base md:text-lg font-light leading-relaxed max-w-2xl mx-auto">
                                    Noël affiche complet — toute la brigade de notre atelier de Saint-Georges-sur-Meuse se consacre désormais à la préparation artisanale de vos <strong>Menus du Nouvel An et de la Saint-Sylvestre 2026</strong>. Retrouvez nos 3 formules 4 services et notre carte festive à emporter !
                                </p>

                                <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
                                    <Link
                                        href="/menus-fetes"
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3.5 sm:py-4 rounded-full bg-black hover:bg-[#D4AF37] text-[#D4AF37] hover:text-black font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md hover:shadow-xl transition-all duration-300"
                                    >
                                        <span>Découvrir les Menus de Fêtes 2026</span>
                                        <ArrowRight size={16} aria-hidden="true" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ) : (
                    <div className="bg-white rounded-3xl shadow-lg border border-neutral-100 overflow-hidden">
                        {/* Tab Headers */}
                        <div className="flex flex-wrap border-b border-neutral-100">
                            {displayedWeeks.map((menu) => (
                                <button
                                    key={menu.id}
                                    onClick={() => setActiveTab(menu.id)}
                                    className={`flex-1 py-3.5 sm:py-5 px-2.5 sm:px-4 text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider sm:tracking-widest transition-all duration-300 relative ${activeTab === menu.id
                                        ? "text-[#D4AF37] bg-neutral-50"
                                        : "text-neutral-500 hover:bg-neutral-50 hover:text-black"
                                        }`}
                                >
                                    {menu.week}
                                    {activeTab === menu.id && (
                                        <motion.div
                                            layoutId="activeTab"
                                            className="absolute bottom-0 left-0 w-full h-1 bg-[#D4AF37]"
                                        />
                                    )}
                                </button>
                            ))}
                        </div>

                        {/* Tab Content */}
                        <div className="p-4 sm:p-6 md:p-10">
                            <AnimatePresence mode="wait">
                                {displayedWeeks.map((menu) => (
                                    activeTab === menu.id && (
                                        <motion.div
                                            key={menu.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.3 }}
                                            className="space-y-6 sm:space-y-8"
                                        >
                                            {/* Soups of the week */}
                                            <div className="bg-neutral-50 p-4 sm:p-6 rounded-2xl border border-neutral-200">
                                                <h4 className="text-xs sm:text-sm font-bold text-neutral-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <CalendarDays size={16} aria-hidden="true" /> Potages de la semaine
                                                </h4>
                                                <div className="flex flex-wrap gap-2.5 sm:gap-4">
                                                    {menu.soups.map((soup, idx) => (
                                                        <span key={idx} className="bg-white px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-black font-medium text-xs sm:text-sm shadow-sm border border-neutral-100">
                                                            {soup}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Daily Meals Grid */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 md:gap-6">
                                                {/* On filtre les plats avant de les afficher */}
                                                {menu.days.filter(dayItem => isVisible(dayItem.day, menu.id)).length > 0 ? (
                                                    menu.days
                                                        .filter(dayItem => isVisible(dayItem.day, menu.id))
                                                        .map((dayItem, idx) => (
                                                            <div
                                                                role="button"
                                                                tabIndex={0}
                                                                onClick={() => handleOpenModal(menu.id, dayItem.day, menu.soups)}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === "Enter" || e.key === " ") {
                                                                        e.preventDefault();
                                                                        handleOpenModal(menu.id, dayItem.day, menu.soups);
                                                                    }
                                                                }}
                                                                key={idx}
                                                                className="flex flex-col justify-between p-4 sm:p-6 rounded-2xl border border-neutral-100 hover:border-[#D4AF37] hover:shadow-lg hover:-translate-y-1 transition-all duration-300 bg-white group cursor-pointer relative overflow-hidden"
                                                            >
                                                                <div className="absolute top-0 right-0 bg-[#D4AF37] text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                                    Ajouter au panier
                                                                </div>
                                                                <div>
                                                                    <h5 className="font-serif text-lg sm:text-xl text-[#D4AF37] mb-1.5 sm:mb-2">
                                                                        {dayItem.date.charAt(0).toUpperCase() + dayItem.date.slice(1).replace(/ 2026$/, '')}
                                                                    </h5>
                                                                    <p className="text-neutral-700 text-sm sm:text-base leading-relaxed font-medium group-hover:text-black transition-colors">
                                                                        {dayItem.meal}
                                                                    </p>
                                                                </div>
                                                                <div className="mt-3.5 sm:mt-4 pt-3.5 sm:pt-4 border-t border-neutral-100 flex justify-between items-center group-hover:border-[#D4AF37]/30 transition-colors">
                                                                    <span className="text-xs text-neutral-400 uppercase tracking-widest">Prix unitaire</span>
                                                                    <span className="font-bold text-base sm:text-lg text-black">{dayItem.price}</span>
                                                                </div>
                                                            </div>
                                                        ))
                                                ) : (
                                                    /* Message affiché quand la semaine est passée ou complète */
                                                    <div className="col-span-full py-10 sm:py-12 px-4 text-center bg-neutral-50 rounded-3xl border border-dashed border-neutral-200 animate-fade-in">
                                                        <UtensilsCrossed className="mx-auto text-neutral-300 mb-4" size={40} aria-hidden="true" />
                                                        <p className="text-neutral-600 font-serif text-lg sm:text-xl italic">
                                                            Les commandes pour cette semaine sont désormais clôturées.
                                                        </p>
                                                        <p className="text-xs sm:text-sm text-neutral-400 mt-2">
                                                            Découvrez nos menus pour les semaines suivantes.
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )
                                ))}
                            </AnimatePresence>
                        </div>
                    </div>
                    )}
                </section>

                {/* COMMENT COMMANDER & OFFRE FIDÉLITÉ */}
                <section aria-labelledby="heading-comment-commander" className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch">
                    {/* Comment Commander */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="lg:col-span-2 bg-white p-4 sm:p-8 md:p-10 rounded-3xl shadow-sm border border-neutral-200"
                    >
                        <h2 id="heading-comment-commander" className="text-2xl sm:text-3xl font-serif text-black mb-5 sm:mb-8 flex items-center gap-3">
                            <span className="w-7 sm:w-8 h-1 bg-[#D4AF37] rounded-full shrink-0" aria-hidden="true"></span>
                            <span>Comment commander ?</span>
                        </h2>

                        <ul className="space-y-4 sm:space-y-6">
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="bg-neutral-100 p-2.5 sm:p-3 rounded-full text-[#D4AF37] shrink-0">
                                    <UtensilsCrossed size={18} className="sm:w-5 sm:h-5" aria-hidden="true" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-neutral-900 mb-0.5 sm:mb-1 text-sm sm:text-base">1. Consultez le menu</h3>
                                    <p className="text-neutral-600 text-xs sm:text-sm leading-relaxed">Découvrez chaque semaine nos plats mijotés et potages maison directement dans le calendrier ci-dessus.</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="bg-neutral-100 p-2.5 sm:p-3 rounded-full text-[#D4AF37] shrink-0">
                                    <ShoppingCart size={18} className="sm:w-5 sm:h-5" aria-hidden="true" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-neutral-900 mb-0.5 sm:mb-1 text-sm sm:text-base">2. Ajoutez au panier</h3>
                                    <p className="text-neutral-600 text-xs sm:text-sm leading-relaxed">Sélectionnez vos plats et quantités directement sur cette page, puis validez votre panier pour accéder au formulaire de contact.</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="bg-neutral-100 p-2.5 sm:p-3 rounded-full text-[#D4AF37] shrink-0">
                                    <Clock size={18} className="sm:w-5 sm:h-5" aria-hidden="true" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-neutral-900 mb-0.5 sm:mb-1 text-sm sm:text-base">3. Délai de réservation</h3>
                                    <p className="text-neutral-600 text-xs sm:text-sm leading-relaxed">Passez commande au plus tard 2 jours avant le jour de retrait (Lundi, Mercredi ou Vendredi).</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3 sm:gap-4">
                                <div className="bg-neutral-100 p-2.5 sm:p-3 rounded-full text-[#D4AF37] shrink-0">
                                    <CreditCard size={18} className="sm:w-5 sm:h-5" aria-hidden="true" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-neutral-900 mb-0.5 sm:mb-1 text-sm sm:text-base">4. Paiement</h3>
                                    <p className="text-neutral-600 text-xs sm:text-sm leading-relaxed">Paiement par virement bancaire uniquement, confirmation de la commande à la réception du paiement. <br />Communication : Nom Prénom + N° de commande.</p>
                                </div>
                            </li>
                        </ul>
                    </motion.div>

                    {/* Offre Fidélité */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="lg:col-span-1 bg-black text-white p-5 sm:p-8 md:p-10 rounded-3xl shadow-xl relative overflow-hidden flex flex-col justify-center border border-[#D4AF37]/30"
                    >
                        <div className="absolute top-0 right-0 w-64 h-64 bg-[#D4AF37]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

                        <div className="relative z-10 flex flex-col items-center text-center space-y-4 sm:space-y-6">
                            <div className="bg-[#D4AF37]/20 p-3.5 sm:p-4 rounded-full text-[#D4AF37]">
                                <Gift size={36} className="sm:w-10 sm:h-10" aria-hidden="true" />
                            </div>
                            <h2 className="text-2xl sm:text-3xl font-serif text-[#D4AF37]">Offre Fidélité</h2>
                            <p className="text-lg sm:text-2xl font-light leading-relaxed">
                                Pour chaque tranche de <strong className="font-bold">10 plats commandés</strong> dans le mois,<br />
                                <span className="text-[#D4AF37] font-bold text-2xl sm:text-3xl block mt-1.5 sm:mt-2">le 11ème plat vous est offert.</span>
                            </p>
                            <div className="mt-2 sm:mt-4 pt-4 sm:pt-6 border-t border-white/20 w-full">
                                <p className="text-neutral-400 text-xs uppercase tracking-widest">
                                    Offre non cumulable. Valable par mois calendaire.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </section>

                {/* FOOTER CTA */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="text-center bg-white p-5 sm:p-8 md:p-12 rounded-3xl shadow-sm border border-neutral-100"
                >
                    <p className="text-neutral-500 text-sm sm:text-base italic max-w-2xl mx-auto">
                        *Menu susceptible d&apos;évoluer en fonction des arrivages et de la saisonnalité.<br />
                        Pour toute question, n&apos;hésitez pas à nous contacter au <a href="tel:+32468385082" className="text-black font-semibold hover:text-[#D4AF37] transition-colors">+32 468 38 50 82</a>.
                    </p>
                </motion.div>
            </div>
        </main>
    );
}