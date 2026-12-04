import type { CartItem } from "@/app/hooks/useCart";

export type FestivePaymentType = "acompte_30" | "paiement_100";

export interface GA4Item {
    item_id?: string;
    item_name: string;
    item_category: string;
    price: number;
    currency?: "EUR";
    quantity: number;
}

export interface AddToCartEventParams {
    item_id?: string;
    item_name: string;
    item_category: "Formule Fêtes" | "À la carte Fêtes" | string;
    price: number;
    currency?: "EUR";
    quantity?: number;
}

export interface BeginCheckoutEventParams {
    value: number;
    currency?: "EUR";
    items: GA4Item[];
}

export interface PurchaseEventParams {
    transaction_id: string;
    value: number;
    currency?: "EUR";
    payment_type: FestivePaymentType;
    items: GA4Item[];
}

type GtagWindow = Window & {
    gtag?: (
        command: "event" | "consent" | "config" | "js",
        targetOrAction: string,
        params?: Record<string, unknown>
    ) => void;
};

function roundCurrency(amount: number): number {
    if (!Number.isFinite(amount)) return 0;
    return Math.round(amount * 100) / 100;
}

export function isAnalyticsConsentRefused(): boolean {
    try {
        const stored = window.localStorage.getItem("cookie_preferences");
        if (!stored) return false;
        const parsed = JSON.parse(stored) as { analytical?: boolean } | null;
        return Boolean(parsed && typeof parsed === "object" && parsed.analytical === false);
    } catch {
        return false;
    }
}

function safeGtagEvent(eventName: string, params: Record<string, unknown>): void {
    try {
        if (typeof window === "undefined") return;
        const win = window as GtagWindow;
        if (typeof win.gtag !== "function") return;
        if (isAnalyticsConsentRefused()) return;

        win.gtag("event", eventName, params);
    } catch {
        // Silencieux si gtag.js / GTM est bloqué par un bloqueur de publicité ou navigateur strict
    }
}

function normalizeItems(items: GA4Item[]): GA4Item[] {
    return items.map((item) => ({
        ...(item.item_id ? { item_id: item.item_id } : {}),
        item_name: item.item_name,
        item_category: item.item_category,
        price: roundCurrency(item.price),
        currency: "EUR",
        quantity: Math.max(1, Math.round(item.quantity || 1)),
    }));
}

/**
 * Convertit les lignes du panier (Formules Fêtes, À la carte Fêtes, Plats préparés + potages)
 * au format attendu par les événements e-commerce GA4 (`items`).
 */
export function mapCartItemsToGA4Items(cartItems: CartItem[]): GA4Item[] {
    const gaItems: GA4Item[] = [];

    for (const item of cartItems) {
        const isFestive =
            item.itemType === "menu_fete" ||
            item.semaineId === "menus-fetes" ||
            item.semaineId.startsWith("menu") ||
            item.semaineId.startsWith("fetes");

        const isFormuleFetes =
            item.badge === "Formule Fêtes" ||
            (isFestive && !item.id.startsWith("carte-"));

        const category = isFormuleFetes
            ? "Formule Fêtes"
            : isFestive
                ? "À la carte Fêtes"
                : "Plats Préparés";

        const cleanName = isFormuleFetes
            ? item.nomPlat.replace(/\s*\(\d+(?:[.,]\d+)?\s*€\)\s*$/, "").trim()
            : item.nomPlat.trim();

        if (item.quantitePlat > 0) {
            gaItems.push({
                item_id: item.id,
                item_name: cleanName,
                item_category: category,
                price: roundCurrency(item.prixUnitairePlat),
                currency: "EUR",
                quantity: item.quantitePlat,
            });
        }

        if (item.soupes && item.prixUnitaireSoupe > 0) {
            for (const [soupName, soupQty] of Object.entries(item.soupes)) {
                if (soupQty > 0) {
                    gaItems.push({
                        item_name: `Potage : ${soupName}`,
                        item_category: "Potages",
                        price: roundCurrency(item.prixUnitaireSoupe),
                        currency: "EUR",
                        quantity: soupQty,
                    });
                }
            }
        }
    }

    return gaItems;
}

/**
 * 1. Événement GA4 `add_to_cart`
 * Déclenché au clic sur « Composer ce menu » ou à l'ajout / incrémentation `+` à la carte.
 */
export function trackAddToCart(params: AddToCartEventParams): void {
    const quantity = Math.max(1, Math.round(params.quantity ?? 1));
    const unitPrice = roundCurrency(params.price);
    const currency = params.currency ?? "EUR";

    const item: GA4Item = {
        ...(params.item_id ? { item_id: params.item_id } : {}),
        item_name: params.item_name,
        item_category: params.item_category,
        price: unitPrice,
        currency,
        quantity,
    };

    safeGtagEvent("add_to_cart", {
        currency,
        value: roundCurrency(unitPrice * quantity),
        item_name: params.item_name,
        item_category: params.item_category,
        price: unitPrice,
        quantity,
        items: [item],
    });
}

/**
 * 2. Événement GA4 `begin_checkout`
 * Déclenché lors du clic sur « Valider ma commande » dans le tiroir panier.
 */
export function trackBeginCheckout(params: BeginCheckoutEventParams): void {
    const currency = params.currency ?? "EUR";
    const items = normalizeItems(params.items);

    safeGtagEvent("begin_checkout", {
        currency,
        value: roundCurrency(params.value),
        items,
    });
}

/**
 * 3. Événement GA4 `purchase`
 * Déclenché uniquement après confirmation serveur `200 OK` de la commande,
 * avec déduplication par `transaction_id` en `sessionStorage`.
 */
export function trackPurchase(params: PurchaseEventParams): void {
    const txId = String(params.transaction_id || "").trim();
    if (!txId || txId === "NOEL-XXXXX") return;

    const dedupeKey = `gtm_purchase_sent_${txId}`;
    try {
        if (typeof window !== "undefined" && window.sessionStorage.getItem(dedupeKey) === "1") {
            return;
        }
    } catch {
        // Continuer si sessionStorage est inaccessible
    }

    const currency = params.currency ?? "EUR";
    const items = normalizeItems(params.items);

    safeGtagEvent("purchase", {
        transaction_id: txId,
        currency,
        value: roundCurrency(params.value),
        payment_type: params.payment_type,
        items,
    });

    try {
        if (typeof window !== "undefined") {
            window.sessionStorage.setItem(dedupeKey, "1");
        }
    } catch {
        // Ignorer si sessionStorage est bloqué
    }
}
