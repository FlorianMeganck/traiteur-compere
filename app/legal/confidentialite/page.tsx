import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Politique de Confidentialité & Données Personnelles",
  description:
    "Découvrez comment Traiteur Compère protège votre vie privée et traite vos données personnelles conformément au Règlement Général sur la Protection des Données.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/legal/confidentialite",
  },
  openGraph: {
    title:
      "Politique de Confidentialité & Données Personnelles | Traiteur Compère",
    description:
      "Découvrez comment Traiteur Compère protège votre vie privée et traite vos données personnelles conformément au Règlement Général sur la Protection des Données.",
    url: "https://www.traiteur-compere.be/legal/confidentialite",
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Traiteur Compère - Politique de Confidentialité",
      },
    ],
  },
};

export default function Confidentialite() {
    return (
        <main className="min-h-screen pt-44 md:pt-48 pb-20 bg-white overflow-x-hidden">
            <div className="max-w-3xl mx-auto px-6">
                <header className="mb-12 text-center">
                    <h1 className="text-4xl font-serif text-black mb-4">Politique de Confidentialité & Protection des Données</h1>
                    <div className="w-24 h-1 bg-[#D4AF37] mx-auto"></div>
                </header>

                <div className="space-y-8 text-gray-700 leading-relaxed font-light">
                    <p className="italic text-lg">
                        Traiteur Compère accorde une importance majeure à la confidentialité de vos données. Cette politique vise à vous informer en toute transparence sur la manière dont nous collectons, utilisons et protégeons vos informations personnelles, conformément au RGPD et à la législation belge.
                    </p>

                    <section>
                        <h2 className="text-2xl font-serif text-black mb-3">1. Responsable du Traitement</h2>
                        <p>
                            Le responsable du traitement des données est Traiteur Compère, représenté par Monsieur Jean-Paul Compère. <br />
                            Pour toute question : <a href="mailto:contact@traiteur-compere.be" className="text-[#927116] hover:underline">contact@traiteur-compere.be</a> <br />
                            Adresse administrative : Région de Liège, Belgique.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-serif text-black mb-3">2. Données Collectées</h2>
                        <p>
                            Nous collectons uniquement les données strictement nécessaires via notre formulaire de contact ou par téléphone : Nom, Prénom, Adresse E-mail, Numéro de téléphone, ainsi que les détails liés à votre événement (date, lieu, type de menu). Aucune donnée sensible (opinions politiques, religieuses, etc.) n&apos;est demandée.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-serif text-black mb-3">3. Utilisation des Données</h2>
                        <p>Vos données sont traitées pour les finalités suivantes :</p>
                        <ul className="list-disc pl-5 mt-2 space-y-1">
                            <li>Répondre à vos demandes de devis et de contact.</li>
                            <li>Exécuter le contrat de prestation traiteur (organisation, livraison, service).</li>
                            <li>Respecter nos obligations légales (comptabilité et facturation).</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-2xl font-serif text-black mb-3">4. Durée de Conservation (Suppression des données)</h2>
                        <p>Vos données ne sont pas conservées au-delà de la durée nécessaire :</p>
                        <ul className="list-disc pl-5 mt-2 space-y-1">
                            <li><strong>Données des prospects (devis sans suite) :</strong> Supprimées automatiquement 3 ans après le dernier contact.</li>
                            <li><strong>Données des clients (facturation) :</strong> Conservées 7 ans conformément aux obligations fiscales belges. Passé ces délais, vos données sont soit supprimées, soit anonymisées.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-2xl font-serif text-black mb-3">5. Partage des Données</h2>
                        <p>
                            Nous ne vendons jamais vos données. Elles ne sont transmises qu&apos;aux tiers indispensables à la bonne exécution de la prestation (ex : comptable pour la facturation) et uniquement dans la limite de leurs missions.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-serif text-black mb-3">6. Vos Droits</h2>
                        <p>
                            Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement (« droit à l&apos;oubli ») et de portabilité de vos données. Pour exercer ce droit, envoyez simplement un e-mail à <a href="mailto:contact@traiteur-compere.be" className="text-[#927116] hover:underline">contact@traiteur-compere.be</a>.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-serif text-black mb-3">7. Cookies &amp; Mesure d&apos;Audience</h2>
                        <p>
                            Outre les cookies techniques strictement essentiels au bon fonctionnement du site (panier de commande, sécurité et mémorisation de vos choix), nous utilisons <strong>Google Tag Manager</strong> et <strong>Google Analytics 4</strong> afin de mesurer l&apos;audience et d&apos;améliorer nos services.
                        </p>
                        <p className="mt-2">
                            Conformément au RGPD et au mode de consentement Google (Consent Mode v2), les traceurs analytiques et marketing sont désactivés par défaut et ne sont activés qu&apos;avec votre consentement préalable explicite. Vous pouvez consulter, personnaliser ou retirer votre consentement à tout moment depuis notre page de <Link href="/gestion-cookies" className="text-[#927116] hover:underline font-medium">Gestion des cookies</Link>.
                        </p>
                    </section>
                </div>

                <div className="mt-16 text-center border-t py-8">
                    <Link href="/" className="text-neutral-600 hover:text-[#927116] transition-colors text-sm uppercase tracking-widest">
                        ← Retour à l&apos;accueil
                    </Link>
                </div>
            </div>
        </main>
    );
}
