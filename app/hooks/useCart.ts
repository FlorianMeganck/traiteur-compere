"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { isPlatVisible } from '../data/plats-prepares';

export type CartItem = {
    id: string; // ex: semaine-1-mardi ou menu-reveillon-noel
    semaineId: string;
    jour: string;
    nomPlat: string;
    prixUnitairePlat: number;
    quantitePlat: number;
    soupes: Record<string, number>;
    prixUnitaireSoupe: number;
    prixTotalLigne: number;
    itemType?: 'plat_prepare' | 'menu_fete';
    badge?: string;
    coursesSummary?: string[];
    coursesDescription?: string;
};

export function useCart() {
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);
    const cartItemsRef = useRef<CartItem[]>([]);

    // Fonction de vérification 48h (pour les plats préparés uniquement)
    const isVisible = useCallback((dayName: string, weekId: string) => {
        // Les Menus de Fêtes sont toujours valides et ne dépendent pas des semaines classiques
        if (weekId.startsWith('menu') || weekId.startsWith('fetes') || weekId === 'menus-fetes') {
            return true;
        }

        return isPlatVisible(dayName, weekId);
    }, []);

    const loadCart = useCallback(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('traiteurCart');
            if (saved) {
                try {
                    const parsed = JSON.parse(saved) as CartItem[];
                    // Vérifier la validité des plats (48h) sans purger les menus de fêtes
                    const validItems = parsed.filter(item => {
                        if (item.itemType === 'menu_fete' || item.semaineId.startsWith('menu') || item.semaineId.startsWith('fetes')) {
                            return true;
                        }
                        return isVisible(item.jour, item.semaineId);
                    });

                    if (validItems.length !== parsed.length) {
                        localStorage.setItem('traiteurCart', JSON.stringify(validItems));
                        // Emettre un événement custom pour notifier qu'un nettoyage a eu lieu
                        window.dispatchEvent(new CustomEvent('cart-cleaned'));
                    }
                    cartItemsRef.current = validItems;
                    setCartItems(prev => (prev.length === 0 && validItems.length === 0 ? prev : validItems));
                } catch {
                    cartItemsRef.current = [];
                    setCartItems(prev => (prev.length === 0 ? prev : []));
                }
            } else {
                cartItemsRef.current = [];
                setCartItems(prev => (prev.length === 0 ? prev : []));
            }
        }
        setIsLoaded(true);
    }, [isVisible]);

    useEffect(() => {
        const timer = setTimeout(() => {
            loadCart();
        }, 0);

        // Listener pour synchroniser le panier entre les onglets
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'traiteurCart') {
                loadCart();
            }
        };
        const handleLocalSync = () => {
            loadCart();
        };

        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('cart-updated', handleLocalSync);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('cart-updated', handleLocalSync);
        };
    }, [loadCart]);

    const saveCart = useCallback((items: CartItem[]) => {
        if (typeof window === 'undefined') return;
        localStorage.setItem('traiteurCart', JSON.stringify(items));
        cartItemsRef.current = items;
        setCartItems(items);
        window.dispatchEvent(new Event('cart-updated'));
    }, []);

    const addMultipleToCart = useCallback((newItems: CartItem[]) => {
        if (!newItems || newItems.length === 0) return;
        const currentCart = [...cartItemsRef.current];

        for (const item of newItems) {
            const existingIndex = currentCart.findIndex(i => i.id === item.id);
            if (existingIndex >= 0) {
                const existing = currentCart[existingIndex];
                const newQty = existing.quantitePlat + item.quantitePlat;
                const totalSoupes = Object.values(existing.soupes || {}).reduce((a, b) => a + b, 0);
                const soupesTotalCost = totalSoupes * (existing.prixUnitaireSoupe || 0);
                const newTotal = (existing.prixUnitairePlat * newQty) + soupesTotalCost;

                currentCart[existingIndex] = {
                    ...existing,
                    quantitePlat: newQty,
                    prixTotalLigne: newTotal
                };
            } else {
                currentCart.push(item);
            }
        }

        saveCart(currentCart);
    }, [saveCart]);

    const addToCart = useCallback((item: CartItem) => {
        addMultipleToCart([item]);
    }, [addMultipleToCart]);

    const removeFromCart = useCallback((id: string) => {
        const current = cartItemsRef.current;
        const newCart = current.filter(i => i.id !== id);
        if (newCart.length === current.length) return;
        saveCart(newCart);
    }, [saveCart]);

    const updateQuantity = useCallback((id: string, delta: number) => {
        const current = cartItemsRef.current;
        const targetItem = current.find(i => i.id === id);
        if (!targetItem) return;

        // Si la quantité passe à 0 ou moins, retirer directement l'article du panier
        if (targetItem.quantitePlat + delta <= 0) {
            removeFromCart(id);
            return;
        }

        const newCart = current.map(item => {
            if (item.id === id) {
                const newQty = item.quantitePlat + delta;
                const totalSoupes = Object.values(item.soupes || {}).reduce((a, b) => a + b, 0);
                const soupesTotalCost = totalSoupes * (item.prixUnitaireSoupe || 0);
                const newTotal = (item.prixUnitairePlat * newQty) + soupesTotalCost;
                return {
                    ...item,
                    quantitePlat: newQty,
                    prixTotalLigne: newTotal
                };
            }
            return item;
        });
        saveCart(newCart);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('cart-bump'));
        }
    }, [removeFromCart, saveCart]);

    const clearCart = useCallback(() => {
        if (typeof window === 'undefined') return;
        const saved = localStorage.getItem('traiteurCart');
        const hasStoredItems = Boolean(saved && saved !== '[]');

        if (!hasStoredItems && cartItemsRef.current.length === 0) {
            if (saved === '[]') {
                localStorage.removeItem('traiteurCart');
            }
            return;
        }

        localStorage.removeItem('traiteurCart');
        cartItemsRef.current = [];
        setCartItems(prev => (prev.length === 0 ? prev : []));
        window.dispatchEvent(new Event('cart-updated'));
    }, []);

    const cartTotal = cartItems.reduce((acc, item) => acc + item.prixTotalLigne, 0);
    const totalItems = cartItems.reduce((acc, item) => acc + item.quantitePlat, 0);

    return {
        cartItems,
        isLoaded,
        addToCart,
        addMultipleToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartTotal,
        totalItems,
        cleanCart: loadCart, // Peut être forcé
    };
}
