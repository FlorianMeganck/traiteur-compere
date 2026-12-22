import type { Metadata } from "next";
import MenusFetesClient from "./MenusFetesClient";
import { menusFetesJsonLd } from "./festive-seo-data";

export const metadata: Metadata = {
    title: "Menus de Fêtes 2026 (Nouvel An / Saint-Sylvestre) — Traiteur Compère | Liège & Saint-Georges-sur-Meuse",
    description:
        "Noël complet — Menus de Nouvel An & Saint-Sylvestre 2026 faits maison à Saint-Georges-sur-Meuse. Retrait ou livraison en Hesbaye (Verlaine, Waremme, Amay, Ans, Liège). Commande en ligne.",
    alternates: {
        canonical: "https://www.traiteur-compere.be/menus-fetes",
    },
    openGraph: {
        title: "Menus de Fêtes 2026 (Nouvel An / Saint-Sylvestre) — Traiteur Compère | Liège & Saint-Georges-sur-Meuse",
        description:
            "Noël complet — Menus de Nouvel An & Saint-Sylvestre 2026 faits maison à Saint-Georges-sur-Meuse. Retrait ou livraison en Hesbaye (Verlaine, Waremme, Amay, Ans, Liège). Commande en ligne.",
        url: "https://www.traiteur-compere.be/menus-fetes",
        type: "website",
        locale: "fr_BE",
        images: [
            {
                url: "/images/menus-fetes-2026.jpg",
                width: 1200,
                height: 630,
                alt: "Menus de Fêtes 2026 (Nouvel An / Saint-Sylvestre) — Traiteur Compère",
            },
        ],
    },
};

export default function MenusFetesPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(menusFetesJsonLd),
                }}
            />
            <MenusFetesClient />
        </>
    );
}
