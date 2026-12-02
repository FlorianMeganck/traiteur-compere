"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function CookieBanner() {
    const [isVisible, setIsVisible] = useState(false);
    const pathname = usePathname();

    useEffect(() => {
        // Vérifie si les préférences sont déjà définies au chargement
        const checkPreferences = () => {
            const preferences = localStorage.getItem("cookie_preferences");
            setIsVisible(!preferences);
        };

        checkPreferences();

        // Écoute les changements provenant d'autres pages (ex: gestion-cookies)
        window.addEventListener('storage', checkPreferences);
        window.addEventListener('cookie-preferences-updated', checkPreferences);

        return () => {
            window.removeEventListener('storage', checkPreferences);
            window.removeEventListener('cookie-preferences-updated', checkPreferences);
        };
    }, []);

    const pushConsentUpdate = (prefs: { essential: boolean; analytical: boolean; marketing: boolean }) => {
        if (typeof window === 'undefined') return;
        const win = window as Window & {
            dataLayer?: unknown[];
            gtag?: (...args: unknown[]) => void;
        };
        win.dataLayer = win.dataLayer || [];
        const analyticsState = prefs.analytical ? 'granted' : 'denied';
        const marketingState = prefs.marketing ? 'granted' : 'denied';
        const consentPayload = {
            analytics_storage: analyticsState,
            ad_storage: marketingState,
            ad_user_data: marketingState,
            ad_personalization: marketingState
        };

        if (typeof win.gtag === 'function') {
            win.gtag('consent', 'update', consentPayload);
        } else {
            (function (..._args: unknown[]) {
                void _args;
                // eslint-disable-next-line prefer-rest-params
                win.dataLayer!.push(arguments);
            })('consent', 'update', consentPayload);
        }

        win.dataLayer.push({
            event: 'cookie_consent_updated',
            ...consentPayload
        });
    };

    const handleRefuseAll = () => {
        const preferences = {
            essential: true,
            analytical: false,
            marketing: false
        };
        localStorage.setItem("cookie_preferences", JSON.stringify(preferences));
        pushConsentUpdate(preferences);
        window.dispatchEvent(new Event('cookie-preferences-updated'));
        setIsVisible(false);
    };

    const handleAcceptAll = () => {
        const preferences = {
            essential: true,
            analytical: true,
            marketing: true
        };
        localStorage.setItem("cookie_preferences", JSON.stringify(preferences));
        pushConsentUpdate(preferences);
        window.dispatchEvent(new Event('cookie-preferences-updated'));
        setIsVisible(false);
    };

    // Don't show banner if user is on the management page or if not visible
    if (!isVisible || pathname === '/gestion-cookies') return null;

    return (
        <div
            id="cookie-banner"
            role="region"
            aria-label="Gestion du consentement aux cookies"
            className="cookie-banner fixed bottom-0 left-0 right-0 z-[55] bg-neutral-900/95 border-t border-[#D4AF37] p-4 md:p-6 backdrop-blur-sm shadow-[0_-4px_12px_rgba(0,0,0,0.2)]"
        >
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6">

                {/* Text Content */}
                <p className="text-white font-sans text-xs sm:text-sm md:text-base text-center md:text-left flex-1 leading-relaxed">
                    Nous utilisons des cookies pour optimiser votre expérience et analyser notre trafic. <br className="hidden md:block" />
                    Vous pouvez modifier vos choix à tout moment via le lien &quot;Gestion des cookies&quot; en bas de page.
                </p>

                {/* Buttons Container */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto">

                    {/* Button 1: Refuse All */}
                    <button
                        type="button"
                        onClick={handleRefuseAll}
                        className="min-h-[44px] px-4 py-2 text-neutral-300 hover:text-white underline text-sm transition-colors duration-300 whitespace-nowrap cursor-pointer"
                    >
                        Tout refuser
                    </button>

                    {/* Button 2: Customize */}
                    <Link
                        href="/gestion-cookies"
                        className="min-h-[44px] inline-flex items-center justify-center px-6 py-2.5 bg-white text-black rounded-full font-bold text-sm hover:bg-gray-200 transition-all duration-300 text-center whitespace-nowrap"
                    >
                        Personnaliser
                    </Link>

                    {/* Button 3: Accept All */}
                    <button
                        type="button"
                        onClick={handleAcceptAll}
                        className="min-h-[44px] px-6 py-2.5 bg-[#D4AF37] text-black rounded-full font-bold text-sm hover:bg-[#c29d2f] transition-all duration-300 uppercase tracking-wide shadow-lg hover:shadow-[#D4AF37]/20 whitespace-nowrap cursor-pointer"
                    >
                        Tout accepter
                    </button>
                </div>
            </div>
        </div>
    );
}
