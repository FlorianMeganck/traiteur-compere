"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarDays, Clock, CreditCard, Gift, UtensilsCrossed, ShoppingCart, X, Plus, Minus, Check, Sparkles, ArrowRight } from "lucide-react";

import { MENU_DATA, isPlatVisible } from "../data/plats-prepares";
import { useCart, CartItem } from "../hooks/useCart";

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
        <main className="min-h-screen bg-gray-50 pb-24 relative overflow-x-hidden">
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

            {/* HERO SECTION */}
            <section className="relative min-h-[480px] sm:min-h-[520px] md:h-[60vh] flex items-center justify-center pt-44 sm:pt-48 md:pt-48 pb-14 md:pb-16">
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

                <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <h1 className="text-4xl md:text-6xl font-serif text-white mb-6 leading-tight">
                            Plats préparés maison : <br className="hidden md:block" />
                            <span className="text-[#D4AF37]">Commande & menu du mois</span>
                        </h1>
                        <p className="text-xl text-neutral-200 font-light tracking-wide">
                            Des saveurs maison, à votre table, chaque jour.
                        </p>
                    </motion.div>
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-6 -mt-16 relative z-20">
                {/* INTRO TEXT BOX */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.6 }}
                    className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-neutral-100 mb-20"
                >
                    <p className="text-neutral-600 text-base sm:text-lg leading-relaxed text-left md:text-center max-w-5xl mx-auto">
                        Parce que bien manger ne devrait pas être un luxe réservé aux fêtes, nous cuisinons pour vous.
                        Retrouvez chaque jour l&apos;exigence qui fait notre réputation depuis plus de deux siècles dans nos plats du terroir préparés avec passion. En famille ou entre collègues, profitez de repas sains et savoureux sans passer des heures aux fourneaux.
                    </p>
                </motion.div>

                {/* HOW IT WORKS & LOYALTY */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-24">
                    {/* Comment Commander */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-neutral-200"
                    >
                        <h2 className="text-2xl font-serif text-black mb-8 flex items-center gap-3">
                            <span className="w-8 h-1 bg-[#D4AF37]"></span>
                            Comment commander ?
                        </h2>

                        <ul className="space-y-6">
                            <li className="flex items-start gap-4">
                                <div className="bg-neutral-100 p-3 rounded-full text-[#D4AF37]">
                                    <UtensilsCrossed size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-neutral-900 mb-1">1. Consultez le menu</h3>
                                    <p className="text-neutral-600 text-sm leading-relaxed">Découvrez chaque semaine nos plats mijotés et potages maison directement dans le calendrier ci-dessous.</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-4">
                                <div className="bg-neutral-100 p-3 rounded-full text-[#D4AF37]">
                                    <ShoppingCart size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-neutral-900 mb-1">2. Ajoutez au panier</h3>
                                    <p className="text-neutral-600 text-sm leading-relaxed">Sélectionnez vos plats et quantités directement sur cette page, puis validez votre panier pour accéder au formulaire de contact.</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-4">
                                <div className="bg-neutral-100 p-3 rounded-full text-[#D4AF37]">
                                    <Clock size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-neutral-900 mb-1">3. Délai de réservation</h3>
                                    <p className="text-neutral-600 text-sm leading-relaxed">Passez commande au plus tard 2 jours avant le jour de retrait (Lundi, Mercredi ou Vendredi).</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-4">
                                <div className="bg-neutral-100 p-3 rounded-full text-[#D4AF37]">
                                    <CreditCard size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-neutral-900 mb-1">4. Paiement</h3>
                                    <p className="text-neutral-600 text-sm leading-relaxed">Paiement par virement bancaire uniquement, confirmation de la commande à la réception du paiement. <br />Communication : Nom Prénom + N° de commande.</p>
                                </div>
                            </li>
                        </ul>
                    </motion.div>

                    {/* Offre Fidélité */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="lg:col-span-1 bg-black text-white p-8 rounded-3xl shadow-xl relative overflow-hidden flex flex-col justify-center border border-[#D4AF37]/30"
                    >
                        <div className="absolute top-0 right-0 w-64 h-64 bg-[#D4AF37]/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>

                        <div className="relative z-10 flex flex-col items-center text-center space-y-6">
                            <div className="bg-[#D4AF37]/20 p-4 rounded-full text-[#D4AF37]">
                                <Gift size={40} />
                            </div>
                            <h2 className="text-3xl font-serif text-[#D4AF37]">Offre Fidélité</h2>
                            <p className="text-2xl font-light leading-relaxed">
                                Pour chaque tranche de <strong className="font-bold">10 plats commandés</strong> dans le mois,<br />
                                <span className="text-[#D4AF37] font-bold text-3xl block mt-2">le 11ème plat vous est offert.</span>
                            </p>
                            <div className="mt-4 pt-6 border-t border-white/20 w-full">
                                <p className="text-neutral-400 text-xs uppercase tracking-widest">
                                    Offre non cumulable. Valable par mois calendaire.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* MENU DU MOIS */}
                <div className="mb-24">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-5xl font-serif text-neutral-900 mb-4">Le Menu du Mois</h2>
                        <div className="w-16 h-1 bg-[#D4AF37] mx-auto rounded-full mb-8"></div>

                        {/* Notice Potage */}
                        <div className="inline-block bg-[#D4AF37]/10 border border-[#D4AF37]/30 px-4 sm:px-6 py-3 rounded-2xl sm:rounded-full">
                            <p className="text-[#8c7322] font-semibold text-sm md:text-base">
                                🥣 <span className="uppercase tracking-wider">Potage maison : 4,00 €</span> <span className="font-normal">(disponible tout au long de la semaine en accompagnement de votre plat).</span>
                            </p>
                        </div>
                    </div>

                    {/* Menu Tabs ou Pause Saisonnière Fêtes */}
                    {!hasAnyAvailableMeal ? (
                        <div className="bg-white rounded-3xl shadow-xl border border-[#D4AF37]/40 p-8 sm:p-12 md:p-14 text-center max-w-4xl mx-auto relative overflow-hidden">
                            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-3xl" />
                            <div className="relative z-10 space-y-6">
                                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FAF6EB] border border-[#D4AF37]/40 text-[#927116] text-xs font-bold uppercase tracking-widest">
                                    <Sparkles size={14} className="text-[#D4AF37]" />
                                    <span>Pause Saisonnière • Période des Fêtes</span>
                                </div>

                                <h3 className="text-2xl sm:text-4xl font-serif text-black leading-snug">
                                    Nos plats préparés de la semaine font une pause pour les Fêtes de fin d&apos;année
                                </h3>

                                <p className="text-neutral-600 text-base sm:text-lg font-light leading-relaxed max-w-2xl mx-auto">
                                    Toute la brigade de notre atelier de Saint-Georges-sur-Meuse se consacre désormais à la préparation artisanale de vos <strong>Menus de Noël et de Nouvel An 2026</strong>. Retrouvez nos 3 formules 4 services et notre carte festive à emporter !
                                </p>

                                <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
                                    <Link
                                        href="/menus-fetes"
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-black hover:bg-[#D4AF37] text-[#D4AF37] hover:text-black font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md hover:shadow-xl transition-all duration-300"
                                    >
                                        <span>Découvrir les Menus de Fêtes 2026</span>
                                        <ArrowRight size={16} />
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
                                    className={`flex-1 py-5 px-4 text-sm md:text-base font-bold uppercase tracking-widest transition-all duration-300 relative ${activeTab === menu.id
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
                        <div className="p-6 md:p-10">
                            <AnimatePresence mode="wait">
                                {displayedWeeks.map((menu) => (
                                    activeTab === menu.id && (
                                        <motion.div
                                            key={menu.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            transition={{ duration: 0.3 }}
                                            className="space-y-8"
                                        >
                                            {/* Soups of the week */}
                                            <div className="bg-neutral-50 p-6 rounded-2xl border border-neutral-200">
                                                <h4 className="text-sm font-bold text-neutral-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <CalendarDays size={16} /> Potages de la semaine
                                                </h4>
                                                <div className="flex flex-wrap gap-4">
                                                    {menu.soups.map((soup, idx) => (
                                                        <span key={idx} className="bg-white px-4 py-2 rounded-full text-black font-medium text-sm shadow-sm border border-neutral-100">
                                                            {soup}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Daily Meals Grid */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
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
                                                                className="flex flex-col justify-between p-6 rounded-2xl border border-neutral-100 hover:border-[#D4AF37] hover:shadow-lg hover:-translate-y-1 transition-all duration-300 bg-white group cursor-pointer relative overflow-hidden"
                                                            >
                                                                <div className="absolute top-0 right-0 bg-[#D4AF37] text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                                    Ajouter au panier
                                                                </div>
                                                                <div>
                                                                    <h5 className="font-serif text-xl text-[#D4AF37] mb-2">
                                                                        {dayItem.date.charAt(0).toUpperCase() + dayItem.date.slice(1).replace(/ 2026$/, '')}
                                                                    </h5>
                                                                    <p className="text-neutral-700 leading-relaxed font-medium group-hover:text-black transition-colors">
                                                                        {dayItem.meal}
                                                                    </p>
                                                                </div>
                                                                <div className="mt-4 pt-4 border-t border-neutral-100 flex justify-between items-center group-hover:border-[#D4AF37]/30 transition-colors">
                                                                    <span className="text-xs text-neutral-400 uppercase tracking-widest">Prix unitaire</span>
                                                                    <span className="font-bold text-lg text-black">{dayItem.price}</span>
                                                                </div>
                                                            </div>
                                                        ))
                                                ) : (
                                                    /* Message affiché quand la semaine est passée ou complète */
                                                    <div className="col-span-full py-12 text-center bg-neutral-50 rounded-3xl border border-dashed border-neutral-200 animate-fade-in">
                                                        <UtensilsCrossed className="mx-auto text-neutral-300 mb-4" size={40} />
                                                        <p className="text-neutral-600 font-serif text-xl italic">
                                                            Les commandes pour cette semaine sont désormais clôturées.
                                                        </p>
                                                        <p className="text-sm text-neutral-400 mt-2">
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
                </div>

                {/* FOOTER CTA */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="text-center bg-white p-12 rounded-3xl shadow-sm border border-neutral-100"
                >
                    <p className="text-neutral-500 italic mb-8 max-w-2xl mx-auto">
                        *Menu susceptible d'évoluer en fonction des arrivages et de la saisonnalité.<br />
                        Pour toute question, n'hésitez pas à nous contacter au <a href="tel:+32468385082" className="text-black font-semibold hover:text-[#D4AF37] transition-colors">+32 468 38 50 82</a>.
                    </p>
                </motion.div>
            </div>
        </main>
    );
}