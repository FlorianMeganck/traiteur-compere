"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function ScrollToTop() {
    const [isVisible, setIsVisible] = useState(false);
    const [hasCookieBanner, setHasCookieBanner] = useState(false);

    useEffect(() => {
        const toggleVisibility = () => {
            setIsVisible(window.scrollY > 300);
        };

        const checkCookieBanner = () => {
            try {
                setHasCookieBanner(!localStorage.getItem("cookie_preferences"));
            } catch {
                setHasCookieBanner(false);
            }
        };

        toggleVisibility();
        checkCookieBanner();

        window.addEventListener("scroll", toggleVisibility, { passive: true });
        window.addEventListener("storage", checkCookieBanner);
        window.addEventListener("cookie-preferences-updated", checkCookieBanner);

        return () => {
            window.removeEventListener("scroll", toggleVisibility);
            window.removeEventListener("storage", checkCookieBanner);
            window.removeEventListener("cookie-preferences-updated", checkCookieBanner);
        };
    }, []);

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    return (
        <button
            type="button"
            onClick={scrollToTop}
            className={`scroll-to-top hidden md:flex items-center justify-center fixed left-8 z-40 min-w-[48px] min-h-[48px] p-3 rounded-full bg-white border border-[#D4AF37] shadow-lg transition-all duration-300 transform hover:scale-110 cursor-pointer group ${
                hasCookieBanner ? "bottom-28" : "bottom-8"
            } ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
            }`}
            aria-label="Retour en haut de la page"
        >
            <ArrowUp
                className="w-6 h-6 text-[#996515] group-hover:text-[#D4AF37] transition-transform duration-500 group-hover:rotate-[360deg]"
                strokeWidth={2}
                aria-hidden="true"
            />
        </button>
    );
}
