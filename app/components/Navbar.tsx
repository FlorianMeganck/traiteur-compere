"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, X, Trash2, Plus, Minus, ArrowRight } from "lucide-react";
import { useCart } from "../hooks/useCart";
import { mapCartItemsToGA4Items, trackBeginCheckout } from "@/lib/analytics";
import { calculateFestiveOrderPricing } from "../data/menus-fetes";

const NAV_LINKS = [
    { href: "/a-propos", label: "À Propos" },
    { href: "/services", label: "Services" },
    { href: "/plats-prepares", label: "Plats Préparés" },
    { href: "/formules", label: "Formules" },
    { href: "/menus-fetes", label: "Menus de Fêtes" },
    { href: "/contact", label: "Contact" },
];

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const [scrolled, setScrolled] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isCartBouncing, setIsCartBouncing] = useState(false);
    const { cartItems, removeFromCart, updateQuantity, cartTotal, totalItems } = useCart();
    const prevTotalItems = useRef(totalItems);

    const handleGoToCarteLibre = () => {
        setIsCartOpen(false);
        if (pathname === "/menus-fetes") {
            setTimeout(() => {
                const el = document.getElementById("carte-libre");
                if (el) {
                    el.scrollIntoView({ behavior: "smooth" });
                } else {
                    window.location.hash = "carte-libre";
                }
            }, 100);
        } else {
            router.push("/menus-fetes#carte-libre");
        }
    };

    useEffect(() => {
        if (totalItems > prevTotalItems.current) {
            const bounceTimer = setTimeout(() => setIsCartBouncing(true), 0);
            const timer = setTimeout(() => setIsCartBouncing(false), 800);
            return () => {
                clearTimeout(bounceTimer);
                clearTimeout(timer);
            };
        }
        prevTotalItems.current = totalItems;
    }, [totalItems]);

    const isHome = pathname === "/";
    const isTransparent = isHome && !scrolled;

    const desktopTextColor = isTransparent ? "text-white" : "text-black";
    const mobileIconColor = isTransparent ? "text-white" : "text-black";
    const hamburgerColor = isTransparent ? "bg-white" : "bg-black";

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50);
        };
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Fermeture via la touche Échap (Escape) pour le menu mobile et le panier
    useEffect(() => {
        if (!isMenuOpen && !isCartOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsMenuOpen(false);
                setIsCartOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isMenuOpen, isCartOpen]);

    // Verrouillage strict du scroll body tant que le menu mobile ou le panier est ouvert
    useEffect(() => {
        if (isMenuOpen || isCartOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
            document.body.style.pointerEvents = "auto";
            document.documentElement.style.pointerEvents = "auto";
        }
        return () => {
            document.body.style.overflow = "";
            document.body.style.pointerEvents = "auto";
            document.documentElement.style.pointerEvents = "auto";
        };
    }, [isMenuOpen, isCartOpen]);

    // Fermer systématiquement les tiroirs/menus et rétablir le body à chaque changement d'URL
    useEffect(() => {
        const timer = setTimeout(() => {
            setIsMenuOpen(false);
            setIsCartOpen(false);
        }, 0);
        if (typeof document !== "undefined") {
            document.body.style.overflow = "";
            document.body.style.pointerEvents = "auto";
            document.documentElement.style.pointerEvents = "auto";
            document.body.removeAttribute("data-scroll-locked");
            document.documentElement.removeAttribute("data-scroll-locked");
        }
        return () => clearTimeout(timer);
    }, [pathname]);

    useEffect(() => {
        const handleOpenCart = () => setIsCartOpen(true);
        const handleCloseCart = () => {
            setIsCartOpen(false);
            if (typeof document !== "undefined") {
                document.body.style.overflow = "";
                document.body.style.pointerEvents = "auto";
                document.documentElement.style.pointerEvents = "auto";
                document.body.removeAttribute("data-scroll-locked");
                document.documentElement.removeAttribute("data-scroll-locked");
            }
        };
        const handleCartBump = () => {
            setIsCartBouncing(true);
            setTimeout(() => setIsCartBouncing(false), 800);
        };
        window.addEventListener("open-cart-drawer", handleOpenCart);
        window.addEventListener("close-cart-drawer", handleCloseCart);
        window.addEventListener("cart-bump", handleCartBump);
        return () => {
            window.removeEventListener("open-cart-drawer", handleOpenCart);
            window.removeEventListener("close-cart-drawer", handleCloseCart);
            window.removeEventListener("cart-bump", handleCartBump);
        };
    }, []);

    const resetBodyOnNavigate = () => {
        setIsMenuOpen(false);
        setIsCartOpen(false);
        if (typeof document !== "undefined") {
            document.body.style.pointerEvents = "auto";
            document.documentElement.style.pointerEvents = "auto";
            document.body.style.overflow = "";
            document.documentElement.style.overflow = "";
            document.body.removeAttribute("data-scroll-locked");
            document.documentElement.removeAttribute("data-scroll-locked");
        }
    };

    const cartButtonAriaLabel =
        totalItems > 0
            ? `Ouvrir le panier de commande (${totalItems} article${totalItems > 1 ? "s" : ""})`
            : "Ouvrir le panier de commande";

    return (
        <>
            <header className="fixed top-0 left-0 w-full z-50">
                {/* Top-Bar Bandeau d'Annonce (Festive) */}
                <Link
                    href="/menus-fetes"
                    className="bg-[#111111] hover:bg-[#181818] text-white py-2.5 md:py-3 px-4 text-center text-xs sm:text-sm font-light tracking-wide flex flex-wrap items-center justify-center gap-1.5 border-b border-[#D4AF37]/30 shadow-sm transition-colors group"
                >
                    <span className="text-[#D4AF37] text-xs sm:text-sm" aria-hidden="true">✨</span>
                    <span>
                        <strong className="font-semibold text-white">Menus de Fêtes 2026</strong> : Les réservations de réveillon sont ouvertes —{" "}
                        <span className="underline decoration-[#D4AF37]/70 text-[#D4AF37] group-hover:text-white font-medium transition-colors">
                            Découvrez nos menus
                        </span>
                    </span>
                </Link>

                <nav
                    aria-label="Navigation principale"
                    className={`w-full transition-colors duration-300 ease-out h-20 sm:h-24 flex items-center ${
                        !isTransparent
                            ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-neutral-100"
                            : "bg-transparent"
                    }`}
                >
                    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 relative">
                        {/* --- DESKTOP LAYOUT (>= 1024px : 3 Zones sans débordement sur tablette 768px) --- */}
                        <div className="hidden lg:flex items-center justify-between w-full relative z-20">
                            {/* ZONE GAUCHE : Réseaux sociaux (xl+) + Liens gauche */}
                            <div className="flex-1 flex items-center min-w-0 relative z-20">
                                <div className="hidden xl:flex items-center gap-3.5 shrink-0 mr-6">
                                    <SocialLink
                                        href="https://www.facebook.com/profile.php?id=61582940090708"
                                        ariaLabel="Suivre Traiteur Compère sur Facebook"
                                        icon={<FacebookIcon />}
                                        className={desktopTextColor}
                                    />
                                    <SocialLink
                                        href="https://www.instagram.com/traiteurcompere/"
                                        ariaLabel="Suivre Traiteur Compère sur Instagram"
                                        icon={<InstagramIcon />}
                                        className={desktopTextColor}
                                    />
                                </div>

                                <div className="flex items-center gap-5 xl:gap-8 ml-auto pr-5 xl:pr-8">
                                    <NavLink href={NAV_LINKS[0].href} label={NAV_LINKS[0].label} textColor={desktopTextColor} isActive={pathname === NAV_LINKS[0].href} />
                                    <NavLink href={NAV_LINKS[1].href} label={NAV_LINKS[1].label} textColor={desktopTextColor} isActive={pathname === NAV_LINKS[1].href} />
                                    <NavLink href={NAV_LINKS[2].href} label={NAV_LINKS[2].label} textColor={desktopTextColor} isActive={pathname === NAV_LINKS[2].href} />
                                </div>
                            </div>

                            {/* ZONE CENTRALE : Logo centré */}
                            <div className="shrink-0 flex items-center justify-center px-4 xl:px-6 relative z-30">
                                <Link
                                    href="/"
                                    onClick={resetBodyOnNavigate}
                                    aria-label="Traiteur Compère — Accueil"
                                    className="relative block w-40 h-20 xl:w-48 xl:h-24 transition-transform hover:scale-105 z-30 cursor-pointer pointer-events-auto"
                                >
                                    <Image
                                        src="/images/Logo_traiteur.png"
                                        alt="Traiteur Compère"
                                        fill
                                        sizes="(max-width: 1280px) 160px, 192px"
                                        className={`object-contain transition-all duration-500 ${isTransparent ? "brightness-0 invert drop-shadow-xs" : ""}`}
                                        priority
                                    />
                                </Link>
                            </div>

                            {/* ZONE DROITE : Liens droite + Panier */}
                            <div className="flex-1 flex items-center min-w-0 relative z-20">
                                <div className="flex items-center gap-5 xl:gap-8 pl-5 xl:pl-8">
                                    <NavLink href={NAV_LINKS[3].href} label={NAV_LINKS[3].label} textColor={desktopTextColor} isActive={pathname === NAV_LINKS[3].href} />
                                    <NavLink href={NAV_LINKS[4].href} label={NAV_LINKS[4].label} textColor={desktopTextColor} isActive={pathname === NAV_LINKS[4].href} />
                                    <NavLink href={NAV_LINKS[5].href} label={NAV_LINKS[5].label} textColor={desktopTextColor} isActive={pathname === NAV_LINKS[5].href} />
                                </div>

                                <div className="flex items-center shrink-0 ml-auto pl-2">
                                    <motion.button
                                        type="button"
                                        onClick={() => setIsCartOpen(true)}
                                        animate={
                                            isCartBouncing
                                                ? {
                                                      scale: [1, 1.28, 0.92, 1.15, 1],
                                                      rotate: [0, -8, 8, -4, 4, 0],
                                                  }
                                                : { scale: 1, rotate: 0 }
                                        }
                                        transition={{ duration: 0.55, ease: "easeInOut" }}
                                        className={`relative flex items-center justify-center min-w-[44px] min-h-[44px] p-2 rounded-full transition-colors cursor-pointer ${desktopTextColor} hover:text-[#D4AF37] hover:bg-black/5 pointer-events-auto`}
                                        aria-label={cartButtonAriaLabel}
                                        aria-expanded={isCartOpen}
                                    >
                                        <ShoppingCart size={23} className={isCartBouncing ? "text-[#D4AF37]" : ""} aria-hidden="true" />
                                        {totalItems > 0 && (
                                            <motion.span
                                                key={totalItems}
                                                initial={{ scale: 0.3 }}
                                                animate={{ scale: 1 }}
                                                className="absolute top-0.5 right-0.5 translate-x-1/4 -translate-y-1/4 bg-[#D4AF37] text-black text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-md ring-2 ring-white"
                                            >
                                                {totalItems}
                                            </motion.span>
                                        )}
                                    </motion.button>
                                </div>
                            </div>
                        </div>

                        {/* --- MOBILE & TABLET PORTRAIT LAYOUT (< 1024px) --- */}
                        <div className="lg:hidden flex justify-between items-center w-full relative z-20">
                            <Link
                                href="/"
                                onClick={resetBodyOnNavigate}
                                aria-label="Traiteur Compère — Accueil"
                                className="relative block w-32 h-16 sm:w-40 sm:h-20 transition-transform hover:scale-105 z-30 cursor-pointer pointer-events-auto"
                            >
                                <Image
                                    src="/images/Logo_traiteur.png"
                                    alt="Traiteur Compère"
                                    fill
                                    sizes="(max-width: 640px) 128px, 160px"
                                    className={`object-contain transition-all duration-500 ${isTransparent ? "brightness-0 invert drop-shadow-xs" : ""}`}
                                    priority
                                />
                            </Link>

                            <div className="flex items-center gap-2 sm:gap-3 relative z-30 pointer-events-auto">
                                {/* Bouton Panier Mobile */}
                                <motion.button
                                    type="button"
                                    onClick={() => {
                                        setIsMenuOpen(false);
                                        setIsCartOpen(true);
                                    }}
                                    animate={
                                        isCartBouncing
                                            ? {
                                                  scale: [1, 1.25, 0.95, 1.15, 1],
                                                  rotate: [0, -8, 8, -4, 4, 0],
                                              }
                                            : { scale: 1, rotate: 0 }
                                    }
                                    transition={{ duration: 0.55, ease: "easeInOut" }}
                                    className={`relative flex items-center justify-center min-w-[44px] min-h-[44px] p-2 rounded-full transition-colors cursor-pointer ${mobileIconColor} hover:text-[#D4AF37] z-30 pointer-events-auto`}
                                    aria-label={cartButtonAriaLabel}
                                    aria-expanded={isCartOpen}
                                >
                                    <ShoppingCart size={24} className={isCartBouncing ? "text-[#D4AF37]" : ""} aria-hidden="true" />
                                    {totalItems > 0 && (
                                        <motion.span
                                            key={totalItems}
                                            initial={{ scale: 0.3 }}
                                            animate={{ scale: 1 }}
                                            className="absolute top-0.5 right-0.5 translate-x-1/4 -translate-y-1/4 bg-[#D4AF37] text-black text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-sm ring-2 ring-white"
                                        >
                                            {totalItems}
                                        </motion.span>
                                    )}
                                </motion.button>

                                {/* Bouton Burger Mobile (44x44px minimum) */}
                                <button
                                    type="button"
                                    onClick={() => setIsMenuOpen(true)}
                                    aria-label="Ouvrir le menu"
                                    aria-expanded={isMenuOpen}
                                    aria-controls="mobile-menu-overlay"
                                    className="flex flex-col justify-center items-center min-w-[44px] min-h-[44px] w-11 h-11 gap-1.5 rounded-full cursor-pointer transition-colors hover:bg-black/5"
                                >
                                    <span className={`block w-7 h-[2px] rounded-full transition-colors duration-300 ${hamburgerColor}`} />
                                    <span className={`block w-7 h-[2px] rounded-full transition-colors duration-300 ${hamburgerColor}`} />
                                    <span className={`block w-7 h-[2px] rounded-full transition-colors duration-300 ${hamburgerColor}`} />
                                </button>
                            </div>
                        </div>
                    </div>
                </nav>
            </header>

            {/* ================================================================= */}
            {/* OVERLAY MENU MOBILE (HORS <header> POUR ÉVITER LE PIÈGE BLUR CSS) */}
            {/* ================================================================= */}
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        id="mobile-menu-overlay"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Menu de navigation mobile"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className="fixed inset-0 z-[65] bg-[#0B0B0B]/96 backdrop-blur-md flex flex-col overflow-y-auto overscroll-contain lg:hidden"
                    >
                        {/* Barre supérieure de l'overlay : Logo + Bouton Croix explicite aligné sur le burger */}
                        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 pt-12 sm:pt-14 pb-4 flex items-center justify-between shrink-0">
                            <Link
                                href="/"
                                onClick={resetBodyOnNavigate}
                                aria-label="Traiteur Compère — Accueil"
                                className="relative block w-32 h-16 sm:w-40 sm:h-20"
                            >
                                <Image
                                    src="/images/Logo_traiteur.png"
                                    alt="Traiteur Compère"
                                    fill
                                    sizes="160px"
                                    className="object-contain brightness-0 invert"
                                />
                            </Link>

                            {/* Bouton de fermeture explicite (✕) — zone tactile >= 44x44px */}
                            <button
                                type="button"
                                onClick={() => setIsMenuOpen(false)}
                                aria-label="Fermer le menu"
                                className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full border border-white/25 bg-white/10 hover:bg-[#D4AF37] hover:border-[#D4AF37] text-white hover:text-black flex items-center justify-center transition-all duration-300 ease-out cursor-pointer"
                            >
                                <X size={24} strokeWidth={2.25} aria-hidden="true" />
                            </button>
                        </div>

                        {/* Liens de navigation avec apparition fluide en cascade légère */}
                        <div className="flex-1 flex flex-col items-center justify-center px-6 py-6 text-center">
                            <nav aria-label="Menu mobile" className="flex flex-col items-center gap-5 sm:gap-6 mb-8">
                                {NAV_LINKS.map((link, index) => (
                                    <motion.div
                                        key={link.href}
                                        initial={{ opacity: 0, y: 14 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 8 }}
                                        transition={{
                                            duration: 0.3,
                                            ease: "easeOut",
                                            delay: 0.04 + index * 0.04,
                                        }}
                                    >
                                        <MobileLink
                                            href={link.href}
                                            label={link.label}
                                            isActive={pathname === link.href}
                                            onClick={() => setIsMenuOpen(false)}
                                        />
                                    </motion.div>
                                ))}
                            </nav>

                            <motion.div
                                initial={{ opacity: 0, scaleX: 0.6 }}
                                animate={{ opacity: 1, scaleX: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.3, ease: "easeOut", delay: 0.28 }}
                                className="w-16 h-[1px] bg-[#D4AF37]/40 mb-7"
                                aria-hidden="true"
                            />

                            {/* Icônes Réseaux Sociaux en cascade */}
                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 6 }}
                                transition={{ duration: 0.3, ease: "easeOut", delay: 0.32 }}
                                className="flex items-center gap-6"
                            >
                                <SocialLink
                                    href="https://www.facebook.com/profile.php?id=61582940090708"
                                    ariaLabel="Suivre Traiteur Compère sur Facebook"
                                    icon={<FacebookIcon size={26} />}
                                    className="text-white min-w-[44px] min-h-[44px] rounded-full border border-white/15 bg-white/5 flex items-center justify-center"
                                />
                                <SocialLink
                                    href="https://www.instagram.com/traiteurcompere/"
                                    ariaLabel="Suivre Traiteur Compère sur Instagram"
                                    icon={<InstagramIcon size={26} />}
                                    className="text-white min-w-[44px] min-h-[44px] rounded-full border border-white/15 bg-white/5 flex items-center justify-center"
                                />
                            </motion.div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ================================================================= */}
            {/* TIROIR LATÉRAL DU PANIER (CART SIDE DRAWER)                       */}
            {/* ================================================================= */}
            <AnimatePresence>
                {isCartOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.25, ease: "easeOut" }}
                            onClick={() => setIsCartOpen(false)}
                            className="fixed inset-0 bg-black/55 z-[70]"
                            aria-hidden="true"
                        />
                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Panier de commande"
                            initial={{ x: "100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="fixed top-0 right-0 h-[100dvh] w-full sm:w-[500px] md:w-[530px] lg:w-[560px] max-w-full bg-white z-[75] shadow-2xl flex flex-col sm:rounded-l-3xl overflow-hidden"
                        >
                            {/* 1. HEADER COMPACT */}
                            <div className="px-6 py-4 border-b border-neutral-100 flex justify-between items-center bg-[#FAF9F6] shrink-0">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/15 text-[#927116] flex items-center justify-center">
                                        <ShoppingCart size={17} aria-hidden="true" />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="font-serif font-bold text-lg text-neutral-900">
                                            Panier
                                        </h2>
                                        <span className="text-xs bg-neutral-200/80 text-neutral-700 font-medium px-2.5 py-0.5 rounded-full">
                                            {totalItems} {totalItems > 1 ? "articles" : "article"}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsCartOpen(false)}
                                    className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-700 hover:text-black flex items-center justify-center transition-all duration-200 cursor-pointer"
                                    aria-label="Fermer le panier"
                                >
                                    <X size={18} aria-hidden="true" />
                                </button>
                            </div>

                            {/* 2. CORPS DÉFILABLE */}
                            <div className="flex-1 overflow-y-auto overscroll-y-contain p-4 sm:p-5 space-y-2.5 bg-[#FBFBFA]">
                                {cartItems.length === 0 ? (
                                    <div className="text-center text-neutral-500 py-16 px-4 space-y-3">
                                        <div className="w-16 h-16 rounded-full bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto mb-2">
                                            <ShoppingCart size={28} aria-hidden="true" />
                                        </div>
                                        <h3 className="font-serif text-lg text-neutral-800">Votre panier est vide</h3>
                                        <p className="text-xs text-neutral-500 max-w-xs mx-auto leading-relaxed">
                                            Explorez nos menus de fêtes et nos plats préparés pour commencer votre commande.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        {cartItems.map((item) => {
                                            const isFestive =
                                                item.itemType === "menu_fete" ||
                                                item.semaineId.startsWith("menu") ||
                                                item.semaineId.startsWith("fetes");
                                            const isFormule =
                                                isFestive &&
                                                (item.badge?.toLowerCase().includes("formule") ||
                                                    item.id.startsWith("formule") ||
                                                    Boolean(item.coursesSummary && item.coursesSummary.length > 0));
                                            const isCarte = isFestive && !isFormule;

                                            return (
                                                <div
                                                    key={item.id}
                                                    className="bg-white border border-neutral-200/90 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition-shadow"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-1.5 mb-1">
                                                                <span
                                                                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                                                                        isFormule
                                                                            ? "bg-[#D4AF37]/15 text-[#927116] border border-[#D4AF37]/35"
                                                                            : isCarte
                                                                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                                                                              : "bg-neutral-100 text-neutral-700"
                                                                    }`}
                                                                >
                                                                    {isFormule ? "Formule" : isCarte ? "À la carte" : "Semaine"}
                                                                </span>
                                                                {!isFestive && (
                                                                    <span className="text-[10px] text-neutral-500 capitalize truncate">
                                                                        {item.jour}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <h4 className="font-serif font-bold text-neutral-900 text-sm leading-snug">
                                                                {item.nomPlat}
                                                            </h4>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() => removeFromCart(item.id)}
                                                            className="w-8 h-8 flex items-center justify-center rounded-lg text-neutral-500 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                                                            title="Supprimer l'article"
                                                            aria-label={`Supprimer ${item.nomPlat} du panier`}
                                                        >
                                                            <Trash2 size={15} aria-hidden="true" />
                                                        </button>
                                                    </div>

                                                    {isFormule && item.coursesSummary && item.coursesSummary.length > 0 && (
                                                        <div className="mt-1.5 text-[11px] text-neutral-600 font-serif italic leading-snug space-y-0.5 pl-2 border-l border-[#D4AF37]/40">
                                                            {item.coursesSummary.map((course, idx) => {
                                                                const parts = course.split(":");
                                                                const val = parts.slice(1).join(":").trim() || course;
                                                                return (
                                                                    <p key={idx} className="line-clamp-1">
                                                                        • {val}
                                                                    </p>
                                                                );
                                                            })}
                                                        </div>
                                                    )}

                                                    {item.soupes &&
                                                        Object.entries(item.soupes).map(
                                                            ([soupe, qty]) =>
                                                                qty > 0 && (
                                                                    <div
                                                                        key={soupe}
                                                                        className="flex justify-between items-center text-[11px] text-neutral-600 mt-1 pl-2 border-l-2 border-[#D4AF37]/50 py-0.5"
                                                                    >
                                                                        <span>
                                                                            + {qty}x {soupe}
                                                                        </span>
                                                                        <span className="font-semibold text-neutral-900">
                                                                            {qty * (item.prixUnitaireSoupe || 0)} €
                                                                        </span>
                                                                    </div>
                                                                )
                                                        )}

                                                    <div className="flex justify-between items-center pt-2 mt-2 border-t border-neutral-100">
                                                        <div className="inline-flex items-center gap-1.5 bg-neutral-50 border border-neutral-200/80 p-1 rounded-full shadow-2xs">
                                                            <button
                                                                type="button"
                                                                onClick={() => updateQuantity(item.id, -1)}
                                                                className="w-7 h-7 flex items-center justify-center rounded-full bg-white text-neutral-700 hover:text-red-600 hover:bg-neutral-100 shadow-2xs transition-colors cursor-pointer"
                                                                title={item.quantitePlat === 1 ? "Supprimer" : "Diminuer"}
                                                                aria-label={`Diminuer la quantité de ${item.nomPlat}`}
                                                            >
                                                                <Minus size={12} aria-hidden="true" />
                                                            </button>
                                                            <span className="w-6 text-center font-bold text-xs text-neutral-900 font-serif">
                                                                {item.quantitePlat}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => updateQuantity(item.id, 1)}
                                                                className="w-7 h-7 flex items-center justify-center rounded-full bg-white text-neutral-700 hover:text-black hover:bg-neutral-100 shadow-2xs transition-colors cursor-pointer"
                                                                title="Augmenter"
                                                                aria-label={`Augmenter la quantité de ${item.nomPlat}`}
                                                            >
                                                                <Plus size={12} aria-hidden="true" />
                                                            </button>
                                                        </div>

                                                        <div className="text-right">
                                                            <span className="text-sm font-bold text-neutral-900 font-serif">
                                                                {item.prixTotalLigne.toLocaleString("fr-BE", {
                                                                    minimumFractionDigits: 2,
                                                                })}{" "}
                                                                €
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        <div className="pt-2 pb-1">
                                            <button
                                                type="button"
                                                onClick={handleGoToCarteLibre}
                                                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#D4AF37]/60 hover:border-[#D4AF37] bg-white hover:bg-[#FAF8F5] text-neutral-800 hover:text-black text-xs font-serif font-bold transition-all flex items-center justify-center gap-1.5 shadow-2xs group cursor-pointer"
                                            >
                                                <Plus size={13} className="text-[#927116] group-hover:scale-110 transition-transform" aria-hidden="true" />
                                                <span>Ajouter un plat à la carte</span>
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* 3. FOOTER COLLÉ EN BAS */}
                            {cartItems.length > 0 &&
                                (() => {
                                    const pricing = calculateFestiveOrderPricing(cartItems);
                                    const isFestive = pricing.hasFestiveItems;

                                    return (
                                        <div className="sticky bottom-0 bg-white border-t border-neutral-100 p-6 space-y-4 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] shrink-0">
                                            {isFestive && pricing.isEarlyBirdEligible && pricing.discountAmount > 0 ? (
                                                <div className="space-y-2 pb-2 border-b border-neutral-100">
                                                    <div className="flex justify-between items-center text-xs text-neutral-600">
                                                        <span>Sous-total brut :</span>
                                                        <span className="font-semibold text-neutral-900">
                                                            {pricing.rawTotal.toLocaleString("fr-BE", {
                                                                minimumFractionDigits: 2,
                                                            })}{" "}
                                                            €
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between items-center text-xs text-[#927116] font-semibold bg-[#D4AF37]/15 px-2.5 py-1.5 rounded-lg border border-[#D4AF37]/30">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="bg-black text-[#D4AF37] text-[10px] font-bold px-1.5 py-0.5 rounded">
                                                                -5%*
                                                            </span>
                                                            <span>Remise Early Bird :</span>
                                                        </div>
                                                        <span className="font-bold">
                                                            -{" "}
                                                            {pricing.discountAmount.toLocaleString("fr-BE", {
                                                                minimumFractionDigits: 2,
                                                            })}{" "}
                                                            €
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between items-baseline pt-1">
                                                        <div>
                                                            <span className="text-sm font-bold text-neutral-900 block">
                                                                Total final TTC
                                                            </span>
                                                            <span className="text-[10px] text-[#927116] font-medium">
                                                                Remise -5% déduite automatiquement
                                                            </span>
                                                        </div>
                                                        <span className="text-3xl font-serif font-bold text-black">
                                                            {pricing.totalNet.toLocaleString("fr-BE", {
                                                                minimumFractionDigits: 2,
                                                            })}{" "}
                                                            €
                                                        </span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex justify-between items-baseline">
                                                    <div>
                                                        <span className="text-sm font-bold text-neutral-900 block">
                                                            Total final TTC
                                                        </span>
                                                        <span className="text-[11px] text-neutral-500">TVA incluse</span>
                                                    </div>
                                                    <span className="text-3xl font-serif font-bold text-black">
                                                        {cartTotal.toLocaleString("fr-BE", {
                                                            minimumFractionDigits: 2,
                                                        })}{" "}
                                                        €
                                                    </span>
                                                </div>
                                            )}
                                            <Link
                                                href={isFestive ? "/contact?type=menus_fetes" : "/contact?type=plat_prepare"}
                                                onClick={() => {
                                                    const checkoutTotalValue =
                                                        isFestive && pricing.isEarlyBirdEligible && pricing.discountAmount > 0
                                                            ? pricing.totalNet
                                                            : cartTotal;
                                                    trackBeginCheckout({
                                                        currency: "EUR",
                                                        value: checkoutTotalValue,
                                                        items: mapCartItemsToGA4Items(cartItems),
                                                    });
                                                    setIsCartOpen(false);
                                                }}
                                                className="w-full bg-black hover:bg-[#D4AF37] text-white hover:text-black font-bold text-center py-4 px-6 rounded-xl flex justify-center items-center gap-2.5 uppercase tracking-wider text-sm transition-all duration-300 shadow-md hover:shadow-xl hover:scale-[1.01]"
                                            >
                                                <span>Valider ma commande</span>
                                                <ArrowRight size={16} aria-hidden="true" />
                                            </Link>
                                            <p className="text-center text-xs text-neutral-600 leading-relaxed pt-0.5">
                                                Un souci pour valider votre commande ?{" "}
                                                <span className="inline-block">
                                                    Appelez directement l&apos;atelier au{" "}
                                                    <a
                                                        href="tel:+32476865407"
                                                        className="inline-flex items-center font-bold text-neutral-900 hover:text-[#927116] underline decoration-[#D4AF37]/70 underline-offset-2 py-2 px-1 -my-1.5 transition-colors"
                                                    >
                                                        0476 86 54 07
                                                    </a>
                                                </span>
                                            </p>
                                        </div>
                                    );
                                })()}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}

// --- SUB-COMPONENTS ---

function NavLink({
    href,
    label,
    textColor,
    isActive,
}: {
    href: string;
    label: string;
    textColor: string;
    isActive: boolean;
}) {
    return (
        <Link
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`relative py-1 text-xs xl:text-sm font-bold tracking-wider xl:tracking-widest uppercase whitespace-nowrap transition-all duration-300 group flex items-center gap-1.5 ${textColor} ${
                isActive ? "opacity-80 border-b-2 border-[#D4AF37]" : "opacity-100 hover:text-[#D4AF37]"
            }`}
        >
            {label}
            {!isActive && (
                <span className="absolute left-0 bottom-0 w-0 h-[2px] bg-[#D4AF37] transition-all duration-300 group-hover:w-full opacity-60" />
            )}
        </Link>
    );
}

function MobileLink({
    href,
    label,
    onClick,
    isActive,
}: {
    href: string;
    label: string;
    onClick: () => void;
    isActive: boolean;
}) {
    return (
        <Link
            href={href}
            onClick={onClick}
            aria-current={isActive ? "page" : undefined}
            className={`inline-block py-1.5 px-4 text-2xl sm:text-3xl font-serif transition-colors duration-300 ease-out relative ${
                isActive ? "text-[#D4AF37]" : "text-white hover:text-[#D4AF37]"
            }`}
        >
            {isActive && (
                <span
                    className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-[#D4AF37] rounded-full"
                    aria-hidden="true"
                />
            )}
            {label}
        </Link>
    );
}

function SocialLink({
    href,
    ariaLabel,
    icon,
    className,
}: {
    href: string;
    ariaLabel: string;
    icon: React.ReactNode;
    className: string;
}) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={ariaLabel}
            className={`${className} hover:text-[#D4AF37] transition-colors duration-300`}
        >
            {icon}
        </a>
    );
}

// --- ICONS ---

function FacebookIcon({ size = 20 }: { size?: number }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
    );
}

function InstagramIcon({ size = 20 }: { size?: number }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
        </svg>
    );
}
