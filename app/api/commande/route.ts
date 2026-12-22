import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import crypto from 'crypto';
import { MENU_DATA, isPlatVisible } from '../../data/plats-prepares';
import {
    FORMULES_FETES,
    CARTE_FETES_ITEMS,
    BOOKLET_PAGES,
    FESTIVE_CALENDAR_DAYS,
    FESTIVE_CLOSED_DATES_ERROR_MESSAGE,
    findFestiveCalendarDay,
    isFestiveDateClosed,
    isFestiveDateJ4Locked,
    calculateFestiveOrderPricing,
    isFestiveCartItem,
    validateAndNormalizeFormuleSummary,
    FestiveValidationMode
} from '../../data/menus-fetes';
import { insertFestiveOrder, buildFestiveOrderResume, FestiveOrderItem } from '../../lib/db';
import { buildEpcQrImageUrl } from '../../lib/festive-emails';
import { escapeHtml, isValidEmailAddress } from '../../lib/escape-html';

const resendApiKey = process.env.RESEND_API_KEY;
const resend = (resendApiKey && resendApiKey.startsWith('re_')) ? new Resend(resendApiKey) : null;

export async function POST(req: Request) {
    try {
        const data = await req.json();

        const {
            Nom, Prenom, Mail, Tel, Societe, Nom_Societe, Date: dateSoumission,
            dateEvenement, creneauRetrait, details_projet, captchaToken, cartItems, typeCommande,
            validationMode
        } = data;

        // 1. Validation de base des champs obligatoires (trim + normalisation et validation stricte téléphone)
        const cleanNomInput = String(Nom || '').trim();
        const cleanPrenomInput = String(Prenom || '').trim();
        const cleanMailInput = String(Mail || '').trim();
        const cleanTelInput = String(Tel || '').trim();

        const PHONE_VALIDATION_ERROR =
            'Numéro de téléphone incomplet ou invalide (10 chiffres pour un GSM belge, ex. 0470 12 34 56)';

        const cleanServerPhone = (rawTel: unknown): { cleaned: string; isBelgianIntl: boolean } => {
            const compact = String(rawTel || '').trim().replace(/[\s.\-/()]/g, '');
            if (!compact) return { cleaned: '', isBelgianIntl: false };

            const isBelgianIntl = /^(?:\+32|0032)/.test(compact);
            const cleaned = isBelgianIntl
                ? compact.replace(/^(?:\+32|0032)0?/, '0')
                : compact;

            return { cleaned, isBelgianIntl };
        };

        const isValidServerPhone = (rawTel: unknown): boolean => {
            const { cleaned, isBelgianIntl } = cleanServerPhone(rawTel);
            if (!cleaned) return false;

            // 1. GSM belge (^04[5-9]) : exige exactement 10 chiffres (ne jamais retomber sur les fixes)
            if (/^04[5-9]/.test(cleaned)) {
                return /^04[5-9]\d{7}$/.test(cleaned);
            }

            // 2. Fixe belge : exige exactement 9 chiffres en excluant les préfixes GSM
            if (cleaned.startsWith('0') && !cleaned.startsWith('00')) {
                return /^0(?!4[5-9])[1-9]\d{7}$/.test(cleaned);
            }

            // 3. Autre numéro international (+ ou 00 hors Belgique) : 10 à 15 chiffres après + ou 00
            if (!isBelgianIntl && (cleaned.startsWith('+') || cleaned.startsWith('00'))) {
                return /^(?:\+|00)[1-9]\d{9,14}$/.test(cleaned);
            }

            // 4. Tout autre format retourne false
            return false;
        };

        const formatDigitGroups = (digits: string, groups: number[]): string => {
            const parts: string[] = [];
            let idx = 0;
            for (const size of groups) {
                if (idx >= digits.length) break;
                parts.push(digits.slice(idx, idx + size));
                idx += size;
            }
            while (idx < digits.length) {
                parts.push(digits.slice(idx, idx + 2));
                idx += 2;
            }
            return parts.join(' ');
        };

        const getIntlCountryCodeLength = (digits: string): number => {
            if (!digits) return 0;
            if (/^[17]/.test(digits)) return 1;
            if (/^(2[07]|3[0123469]|4[013456789]|5[1-8]|6[0-6]|8[1246]|9[0-58])/.test(digits)) return 2;
            return 3;
        };

        const formatServerPhone = (rawTel: unknown): string => {
            const { cleaned, isBelgianIntl } = cleanServerPhone(rawTel);
            if (!cleaned) return '';

            // GSM belge (^04[5-9]\d{7}$) : XXXX XX XX XX
            if (/^04[5-9]\d{7}$/.test(cleaned)) {
                return formatDigitGroups(cleaned, [4, 2, 2, 2]);
            }

            // Fixe belge zone courte (^(0[239]|04[0-4])\d{6,7}$, 9 chiffres) : XX XXX XX XX
            if (/^(0[239]|04[0-4])\d{6,7}$/.test(cleaned) && cleaned.length === 9) {
                return formatDigitGroups(cleaned, [2, 3, 2, 2]);
            }

            // Autre fixe belge (^0[15678]\d{7}$, 9 chiffres) : XXX XX XX XX
            if (/^0[15678]\d{7}$/.test(cleaned)) {
                return formatDigitGroups(cleaned, [3, 2, 2, 2]);
            }

            // Numéro international hors Belgique : format espacé lisible avec indicatif (+ + code pays)
            if (!isBelgianIntl && (cleaned.startsWith('+') || cleaned.startsWith('00'))) {
                const digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned.slice(2);
                const ccLen = getIntlCountryCodeLength(digits);
                if (digits.length <= ccLen) {
                    return `+${digits}`;
                }
                const cc = digits.slice(0, ccLen);
                const rest = digits.slice(ccLen);
                const groups = cc === '1' ? [3, 3, 4, 4] : [3, 2, 2, 2, 2, 2];
                return `+${cc} ${formatDigitGroups(rest, groups)}`;
            }

            return cleaned;
        };

        const normalizedTel = formatServerPhone(Tel);

        if (!cleanNomInput || !cleanPrenomInput || !cleanMailInput || !cleanTelInput) {
            return NextResponse.json({ success: false, error: 'Champs obligatoires manquants (Nom, Prénom, Email, Téléphone)' }, { status: 400 });
        }

        if (!isValidEmailAddress(cleanMailInput)) {
            return NextResponse.json({ success: false, error: 'Format d\'adresse email invalide.' }, { status: 400 });
        }

        if (!isValidServerPhone(Tel)) {
            return NextResponse.json({ success: false, error: PHONE_VALIDATION_ERROR }, { status: 400 });
        }

        if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
            return NextResponse.json({ success: false, error: 'Votre panier est vide' }, { status: 400 });
        }

        // 1.5 Validation stricte reCAPTCHA côté serveur (fail-closed en production)
        const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY?.trim();
        if (process.env.NODE_ENV === 'production' && !recaptchaSecret) {
            console.error('RECAPTCHA_SECRET_KEY manquante en production.');
            return NextResponse.json(
                { success: false, error: 'Service de validation temporairement indisponible. Veuillez réessayer plus tard.' },
                { status: 500 }
            );
        }

        if (recaptchaSecret) {
            if (!captchaToken || typeof captchaToken !== 'string' || !captchaToken.trim()) {
                return NextResponse.json(
                    { success: false, error: 'Veuillez valider le contrôle anti-robot (reCAPTCHA).' },
                    { status: 400 }
                );
            }

            try {
                const verifyRes = await fetch('https://www.google.com/recaptcha/api/siteverify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        secret: recaptchaSecret,
                        response: captchaToken.trim()
                    }).toString()
                });
                const verifyData = (await verifyRes.json()) as { success?: boolean };
                if (verifyData.success !== true) {
                    return NextResponse.json(
                        { success: false, error: 'La validation reCAPTCHA a échoué ou a expiré. Veuillez réessayer.' },
                        { status: 400 }
                    );
                }
            } catch (captchaErr) {
                console.error('Erreur lors de la vérification reCAPTCHA :', captchaErr);
                return NextResponse.json(
                    { success: false, error: 'Impossible de vérifier le reCAPTCHA. Veuillez réessayer.' },
                    { status: 400 }
                );
            }
        }

        const now = new Date();

        // 2. Sécurité : Reconstruction et certification stricte du panier côté serveur depuis les catalogues officiels
        type VerifiedCartItem = FestiveOrderItem & { prixTotalLigne: number };
        const verifiedCartItems: VerifiedCartItem[] = [];
        const allBookletDishes = BOOKLET_PAGES.flatMap(p => p.subsections.flatMap(s => s.dishes));

        let finalTotalPrice = 0;
        let htmlCartDetails = '';
        let hasFestiveItem = false;

        const cleanDishTitle = (raw: unknown): string => {
            let str = String(raw || '').trim();
            const colonIdx = str.indexOf(':');
            if (colonIdx !== -1) {
                str = str.substring(colonIdx + 1).trim();
            }
            return str.replace(/^[•\-\*]\s*/, '').trim();
        };

        const cleanCapitalize = (str: string): string => {
            if (!str) return '';
            const trimmed = String(str).trim();
            return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
        };

        for (const rawItem of cartItems) {
            if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
                return NextResponse.json(
                    { success: false, error: 'Format d\'article du panier invalide.' },
                    { status: 400 }
                );
            }

            const item = rawItem as Record<string, unknown>;
            const rawQty = item.quantitePlat;
            const itemQty = typeof rawQty === 'number'
                ? rawQty
                : (typeof rawQty === 'string' && rawQty.trim() !== '' ? Number(rawQty) : NaN);

            if (!Number.isInteger(itemQty) || itemQty <= 0) {
                return NextResponse.json(
                    { success: false, error: 'Quantité d\'article invalide (doit être un entier strictement positif).' },
                    { status: 400 }
                );
            }

            const rawId = String(item.id || '').trim();
            const rawIdLower = rawId.toLowerCase();
            const rawNom = String(item.nomPlat || '').trim();
            const rawNomLower = rawNom.toLowerCase();

            const matchedFormule = FORMULES_FETES.find(f => {
                const fId = f.id.toLowerCase();
                const fTitle = f.title.toLowerCase();
                return (
                    rawIdLower === fId ||
                    rawIdLower.startsWith(`${fId}-`) ||
                    rawNomLower === fTitle ||
                    rawNomLower.startsWith(`${fTitle} (`)
                );
            });

            const matchedBookletDish = !matchedFormule
                ? allBookletDishes.find(
                    d =>
                        d.title.toLowerCase() === rawNomLower ||
                        (d.shortTitle && d.shortTitle.toLowerCase() === rawNomLower)
                )
                : undefined;

            const matchedCarte = !matchedFormule
                ? CARTE_FETES_ITEMS.find(c => {
                    const cId = c.id.toLowerCase();
                    return (
                        rawIdLower === cId ||
                        rawIdLower === `carte-${cId}` ||
                        rawIdLower.startsWith(`carte-${cId}-`) ||
                        c.title.toLowerCase() === rawNomLower ||
                        (matchedBookletDish !== undefined && matchedBookletDish.id === c.id)
                    );
                })
                : undefined;

            if (matchedFormule || matchedCarte) {
                hasFestiveItem = true;
                const unitPrice = matchedFormule ? matchedFormule.price : matchedCarte!.price;
                const itemTotal = Math.round(unitPrice * itemQty * 100) / 100;
                finalTotalPrice = Math.round((finalTotalPrice + itemTotal) * 100) / 100;

                const officialNomPlat = matchedFormule
                    ? `${matchedFormule.title} (${matchedFormule.price}€)`
                    : matchedCarte!.title;
                const officialBadge = matchedFormule ? 'Formule Fêtes' : matchedCarte!.categoryLabel;

                let cleanCoursesSummary: string[] | undefined;
                if (matchedFormule) {
                    const validatedSummary = validateAndNormalizeFormuleSummary(matchedFormule, item.coursesSummary);
                    if (!validatedSummary) {
                        return NextResponse.json(
                            { success: false, error: 'La composition d\'une formule sélectionnée est invalide ou incomplète.' },
                            { status: 400 }
                        );
                    }
                    cleanCoursesSummary = validatedSummary;
                }
                const cleanCoursesDescription = matchedFormule
                    ? (cleanCoursesSummary ? cleanCoursesSummary.map(cleanDishTitle).join(' / ') : '')
                    : `${matchedCarte!.categoryLabel} • ${matchedCarte!.priceFormatted} / ${matchedCarte!.unitLabel}`;

                verifiedCartItems.push({
                    id: matchedFormule ? (rawId || matchedFormule.id) : `carte-${matchedCarte!.id}`,
                    semaineId: 'menus-fetes',
                    jour: matchedFormule ? 'Réveillon' : 'Fêtes',
                    nomPlat: officialNomPlat,
                    prixUnitairePlat: unitPrice,
                    quantitePlat: itemQty,
                    soupes: {},
                    prixUnitaireSoupe: 0,
                    prixTotalLigne: itemTotal,
                    itemType: 'menu_fete',
                    badge: officialBadge,
                    ...(cleanCoursesSummary && cleanCoursesSummary.length > 0 ? { coursesSummary: cleanCoursesSummary } : {}),
                    ...(cleanCoursesDescription ? { coursesDescription: cleanCoursesDescription } : {})
                });

                let dishes: string[] = [];
                if (cleanCoursesSummary && cleanCoursesSummary.length > 0) {
                    dishes = cleanCoursesSummary.map(cleanDishTitle).filter(Boolean);
                } else if (cleanCoursesDescription) {
                    dishes = [cleanCoursesDescription];
                }

                const coursesHtml = dishes.length > 0 ? `
                    <ul style="margin: 6px 0 0 0; padding: 0 0 0 14px; list-style-type: none; font-size: 12px; color: #555555; line-height: 1.55;">
                        ${dishes.map(d => `<li style="margin-bottom: 2px;"><span style="color: #D4AF37; margin-right: 6px;">•</span>${escapeHtml(d)}</li>`).join('')}
                    </ul>
                ` : '';

                htmlCartDetails += `
                    <tr>
                        <td style="padding: 12px 14px; border-bottom: 1px solid #EFECE6; vertical-align: top;">
                            <div style="font-size: 13px; font-weight: bold; color: #1A1A1A;">
                                ${escapeHtml(officialNomPlat)} <span style="font-weight: normal; color: #777777; font-size: 12px;">(${unitPrice.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €)</span>
                            </div>
                            ${coursesHtml}
                        </td>
                        <td style="padding: 12px 14px; border-bottom: 1px solid #EFECE6; text-align: center; font-weight: bold; font-size: 13px; color: #1A1A1A; vertical-align: top;">
                            ${itemQty}
                        </td>
                        <td style="padding: 12px 14px; border-bottom: 1px solid #EFECE6; text-align: right; font-weight: bold; font-size: 13px; color: #1A1A1A; vertical-align: top; white-space: nowrap;">
                            ${itemTotal.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €
                        </td>
                    </tr>
                `;
            } else {
                // Si l'article est marqué festif mais n'appartient à aucun catalogue festif officiel -> rejet strict
                if (
                    isFestiveCartItem({
                        id: rawId,
                        itemType: typeof item.itemType === 'string' ? item.itemType : undefined,
                        semaineId: typeof item.semaineId === 'string' ? item.semaineId : undefined,
                        nomPlat: rawNom
                    })
                ) {
                    return NextResponse.json(
                        { success: false, error: 'Un ou plusieurs articles festifs sont inconnus au catalogue officiel.' },
                        { status: 400 }
                    );
                }

                // Plats Préparés classiques : vérification stricte dans MENU_DATA
                const rawSemaineId = String(item.semaineId || '').trim();
                const rawJour = String(item.jour || '').trim();
                const weekData = MENU_DATA.find(m => m.id === rawSemaineId);
                const dayData = weekData?.days.find(d => d.day.toLowerCase() === rawJour.toLowerCase());

                if (!weekData || !dayData) {
                    return NextResponse.json(
                        { success: false, error: 'Un ou plusieurs articles du panier sont inconnus au catalogue officiel.' },
                        { status: 400 }
                    );
                }

                if (!isPlatVisible(dayData.day, weekData.id, now)) {
                    return NextResponse.json(
                        { success: false, error: 'Le délai de commande (J-2 avant le retrait) est expiré pour un ou plusieurs plats sélectionnés.' },
                        { status: 400 }
                    );
                }

                const verifiedSoupes: Record<string, number> = {};
                let totalSoupes = 0;

                if (item.soupes !== undefined && item.soupes !== null) {
                    if (typeof item.soupes !== 'object' || Array.isArray(item.soupes)) {
                        return NextResponse.json(
                            { success: false, error: 'Format de potages invalide.' },
                            { status: 400 }
                        );
                    }

                    for (const [soupKey, rawSoupVal] of Object.entries(item.soupes as Record<string, unknown>)) {
                        const parsedSoupQty = typeof rawSoupVal === 'number'
                            ? rawSoupVal
                            : (typeof rawSoupVal === 'string' && rawSoupVal.trim() !== '' ? Number(rawSoupVal) : NaN);

                        if (!Number.isInteger(parsedSoupQty) || parsedSoupQty < 0) {
                            return NextResponse.json(
                                { success: false, error: 'Quantité de potage invalide (doit être un entier positif ou nul).' },
                                { status: 400 }
                            );
                        }

                        if (parsedSoupQty > 0) {
                            const matchedSoup = weekData.soups.find(
                                s => s.toLowerCase() === soupKey.trim().toLowerCase()
                            );
                            if (!matchedSoup) {
                                return NextResponse.json(
                                    { success: false, error: 'Potage inconnu au catalogue officiel de la semaine.' },
                                    { status: 400 }
                                );
                            }
                            verifiedSoupes[matchedSoup] = (verifiedSoupes[matchedSoup] || 0) + parsedSoupQty;
                            totalSoupes += parsedSoupQty;
                        }
                    }
                }

                const pricePlat = parseFloat(dayData.price.replace(',', '.').replace(' €', ''));
                const pricePotage = 4;
                const itemTotal = Math.round(((pricePlat * itemQty) + (totalSoupes * pricePotage)) * 100) / 100;
                finalTotalPrice = Math.round((finalTotalPrice + itemTotal) * 100) / 100;

                verifiedCartItems.push({
                    id: `${weekData.id}-${dayData.day.toLowerCase()}`,
                    semaineId: weekData.id,
                    jour: dayData.day.toLowerCase(),
                    nomPlat: dayData.meal,
                    prixUnitairePlat: pricePlat,
                    quantitePlat: itemQty,
                    soupes: verifiedSoupes,
                    prixUnitaireSoupe: pricePotage,
                    prixTotalLigne: itemTotal,
                    itemType: 'plat_prepare'
                });

                const soupesEntries = Object.entries(verifiedSoupes).filter(([, q]) => q > 0);
                const soupesHtml = soupesEntries.length > 0 ? `
                    <ul style="margin: 6px 0 0 0; padding: 0 0 0 14px; list-style-type: none; font-size: 12px; color: #555555; line-height: 1.55;">
                        ${soupesEntries.map(([s, q]) => `<li style="margin-bottom: 2px;"><span style="color: #D4AF37; margin-right: 6px;">•</span>${q}x ${escapeHtml(s)}</li>`).join('')}
                    </ul>
                ` : '';

                htmlCartDetails += `
                    <tr>
                        <td style="padding: 12px 14px; border-bottom: 1px solid #EFECE6; vertical-align: top;">
                            <div style="font-size: 13px; font-weight: bold; color: #1A1A1A;">
                                ${escapeHtml(dayData.meal)}
                            </div>
                            <div style="font-size: 11px; color: #777777; margin-top: 2px;">
                                ${escapeHtml(dayData.day)}
                            </div>
                            ${soupesHtml}
                        </td>
                        <td style="padding: 12px 14px; border-bottom: 1px solid #EFECE6; text-align: center; font-weight: bold; font-size: 13px; color: #1A1A1A; vertical-align: top;">
                            ${itemQty}
                        </td>
                        <td style="padding: 12px 14px; border-bottom: 1px solid #EFECE6; text-align: right; font-weight: bold; font-size: 13px; color: #1A1A1A; vertical-align: top; white-space: nowrap;">
                            ${itemTotal.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €
                        </td>
                    </tr>
                `;
            }
        }

        const isOrderFestiveContext =
            typeCommande === 'menus_fetes' ||
            typeCommande === 'menu_fetes' ||
            verifiedCartItems.some(i => isFestiveCartItem(i));
        const isFestiveOrder = isOrderFestiveContext || hasFestiveItem;
        const orderTitle = isFestiveOrder ? 'Menus de Fêtes 2026' : 'Plats Préparés';
        const cleanCreneauRetrait = typeof creneauRetrait === 'string' ? creneauRetrait.trim() : '';

        // 2.2 Validation serveur stricte de la date de repas Fêtes (calendrier officiel + verrou J-4 Europe/Brussels) et créneau
        let verifiedFestiveDateLabel = '';
        if (isFestiveOrder) {
            const rawDateEvenement = typeof dateEvenement === 'string' ? dateEvenement.trim() : '';
            const normalizedDateInput = rawDateEvenement.toLowerCase();
            const matchedFestiveDay =
                FESTIVE_CALENDAR_DAYS.find(
                    d =>
                        d.dateValue.toLowerCase() === normalizedDateInput ||
                        d.dayFormatted.toLowerCase() === normalizedDateInput ||
                        d.shortLabel.toLowerCase() === normalizedDateInput
                ) || findFestiveCalendarDay(rawDateEvenement);

            if (!matchedFestiveDay) {
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Date de repas invalide ou hors calendrier officiel des Fêtes (du 20 décembre au 5 janvier).'
                    },
                    { status: 400 }
                );
            }

            if (isFestiveDateClosed(matchedFestiveDay.dateValue)) {
                return NextResponse.json(
                    {
                        success: false,
                        error: FESTIVE_CLOSED_DATES_ERROR_MESSAGE
                    },
                    { status: 400 }
                );
            }

            if (isFestiveDateJ4Locked(rawDateEvenement, now)) {
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Le délai de réservation (J-4 avant la date de retrait) est expiré pour la date choisie.'
                    },
                    { status: 400 }
                );
            }

            if (!cleanCreneauRetrait) {
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Veuillez sélectionner un créneau de retrait à l\'atelier.'
                    },
                    { status: 400 }
                );
            }

            verifiedFestiveDateLabel = matchedFestiveDay.dayFormatted;
        }

        const effectiveDateEvenement = isFestiveOrder
            ? verifiedFestiveDateLabel
            : (typeof dateEvenement === 'string' ? dateEvenement.trim() : '');

        // Informations bancaires officielles
        const IBAN = "BE22 0689 4683 8447";
        const BIC = "GKCCBEBB";
        const BENEFICIAIRE = "MAISON COMPERE";
        const cleanNom = cleanNomInput.replace(/[\r\n]+/g, ' ').toUpperCase();
        const cleanPrenom = cleanPrenomInput.replace(/[\r\n]+/g, ' ').toUpperCase();

        // Calcul tarifaire certifié côté serveur (exclusivement sur verifiedCartItems)
        const requestedValidationMode: FestiveValidationMode =
            validationMode === 'acompte_30' ? 'acompte_30' : 'totalite_100';
        const festivePricing = calculateFestiveOrderPricing(
            verifiedCartItems,
            requestedValidationMode,
            now
        );
        const isAcompteMode = isFestiveOrder && festivePricing.validationMode === 'acompte_30';

        const amountToPayNow = isFestiveOrder ? Number(festivePricing.amountToPayNow || 0) : Number(finalTotalPrice || 0);
        const totalNetPrice = isFestiveOrder ? Number(festivePricing.totalNet || 0) : Number(finalTotalPrice || 0);

        // Jeton unique (UUID) pour validation en 1 clic par le traiteur (statut initial : pending_payment)
        const validationToken = isFestiveOrder ? crypto.randomUUID() : null;
        const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ||
            (process.env.VERCEL_PROJECT_PRODUCTION_URL
                ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
                : 'https://www.traiteur-compere.be');
        const confirmPaymentUrl = validationToken
            ? `${baseUrl.replace(/\/$/, '')}/api/orders/confirm-payment?token=${encodeURIComponent(validationToken)}`
            : '';

        // 2.5 Génération garantie d'un numéro unique NOEL-XXXXX et persistance en Base de Données (jusqu'à 10 tentatives)
        let formattedOrderNumber = '';
        if (isFestiveOrder) {
            const MAX_ID_ATTEMPTS = 10;
            let inserted = false;
            const resumeCommande = buildFestiveOrderResume(verifiedCartItems, []);

            for (let attempt = 1; attempt <= MAX_ID_ATTEMPTS; attempt++) {
                const candidateDigits = Math.floor(Math.random() * 90000) + 10000;
                const candidateOrderNumber = `NOEL-${candidateDigits}`;

                const ok = await insertFestiveOrder({
                    id: candidateOrderNumber,
                    prenom: cleanPrenom,
                    nom: cleanNom,
                    email: cleanMailInput.toLowerCase(),
                    telephone: normalizedTel,
                    repas_date: verifiedFestiveDateLabel,
                    retrait_slot: cleanCreneauRetrait,
                    payment_mode: isAcompteMode ? 'acompte_30' : 'total_100',
                    status: 'pending_payment',
                    validation_token: validationToken,
                    total_initial: totalNetPrice,
                    early_bird_discount: festivePricing.discountAmount || 0,
                    amount_paid_initial: amountToPayNow,
                    balance_remaining: isAcompteMode ? (festivePricing.remainingBalance || 0) : 0,
                    items: verifiedCartItems,
                    additional_items: [],
                    resume_commande: resumeCommande,
                    notes: String(details_projet || '')
                });

                if (ok) {
                    formattedOrderNumber = candidateOrderNumber;
                    inserted = true;
                    break;
                }
            }

            if (!inserted) {
                console.error('Échec critique : impossible de générer un identifiant NOEL-XXXXX unique après 10 tentatives.');
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Impossible d\'enregistrer la commande après plusieurs tentatives. Veuillez réessayer dans un instant.'
                    },
                    { status: 500 }
                );
            }
        } else {
            const randomDigits = Math.floor(Math.random() * 90000) + 10000;
            formattedOrderNumber = String(randomDigits);
        }

        const COMMUNICATION = isFestiveOrder
            ? `${formattedOrderNumber} - ${isAcompteMode ? 'ACOMPTE 30%' : 'TOTAL 100%'} - ${cleanNom} ${cleanPrenom}`
            : `COMMANDE #${formattedOrderNumber} ${cleanNom} ${cleanPrenom}`;

        // QR Code EPC SEPA pour le montant choisi (30% ou 100%)
        const epcQrUrl = buildEpcQrImageUrl(amountToPayNow, COMMUNICATION);

        // Totalisation de la production cuisine pour le traiteur (sur verifiedCartItems)
        const kitchenTotals: Record<string, { category: string; count: number }> = {};
        const recordKitchenDish = (dishName: unknown, category: string, qty: number) => {
            if (!dishName) return;
            const cleanName = String(dishName).trim();
            if (!cleanName) return;
            if (!kitchenTotals[cleanName]) {
                kitchenTotals[cleanName] = { category, count: 0 };
            }
            kitchenTotals[cleanName].count += (Number(qty) || 1);
        };

        for (const item of verifiedCartItems) {
            const isFestive = isFestiveCartItem(item) || isFestiveOrder;
            const qty = Number(item.quantitePlat) || 1;

            if (isFestive) {
                if (item.coursesSummary && Array.isArray(item.coursesSummary) && item.coursesSummary.length > 0) {
                    for (const courseStr of item.coursesSummary) {
                        const str = String(courseStr || '');
                        const colonIdx = str.indexOf(':');
                        if (colonIdx !== -1) {
                            const category = str.substring(0, colonIdx).trim();
                            const dish = str.substring(colonIdx + 1).trim();
                            recordKitchenDish(dish, category, qty);
                        } else {
                            recordKitchenDish(str, 'Choix menu', qty);
                        }
                    }
                } else {
                    recordKitchenDish(item.nomPlat || 'Mets de fête', item.badge || 'À la carte', qty);
                }
            }
        }

        const kitchenRowsHTML = Object.entries(kitchenTotals)
            .sort((a, b) => a[1].category.localeCompare(b[1].category) || a[0].localeCompare(b[0]))
            .map(([dish, info]) => `
                <tr>
                    <td style="padding: 8px 12px; border-bottom: 1px solid #EFECE6; font-size: 11px; color: #777777; font-weight: bold; text-transform: uppercase;">${escapeHtml(info.category)}</td>
                    <td style="padding: 8px 12px; border-bottom: 1px solid #EFECE6; font-size: 13px; color: #1A1A1A;">${escapeHtml(dish)}</td>
                    <td style="padding: 8px 12px; border-bottom: 1px solid #EFECE6; font-size: 14px; font-weight: bold; text-align: right; color: #B89327;">${info.count}</td>
                </tr>
            `).join('');

        const kitchenSummaryTableHTML = isFestiveOrder && Object.keys(kitchenTotals).length > 0 ? `
            <div style="margin-top: 28px; border: 1px solid #E8E2D5; border-radius: 8px; overflow: hidden; background-color: #FFFFFF;">
                <div style="background-color: #F7F5F0; border-bottom: 1px solid #E8E2D5; padding: 10px 14px;">
                    <span style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #B89327;">TOTALISATION DE LA PRODUCTION CUISINE</span>
                </div>
                <table style="width: 100%; border-collapse: collapse; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                    <thead>
                        <tr style="background-color: #FAF9F6; border-bottom: 1px solid #EFECE6;">
                            <th style="padding: 8px 12px; text-align: left; font-size: 11px; color: #666666; font-weight: 700; width: 25%; text-transform: uppercase;">Poste</th>
                            <th style="padding: 8px 12px; text-align: left; font-size: 11px; color: #666666; font-weight: 700; text-transform: uppercase;">Préparation / Plat</th>
                            <th style="padding: 8px 12px; text-align: right; font-size: 11px; color: #666666; font-weight: 700; width: 20%; text-transform: uppercase;">Portions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${kitchenRowsHTML}
                    </tbody>
                </table>
            </div>
        ` : '';

        const buildTableFooterHTML = (includeRemainingBalanceRow: boolean) => isFestiveOrder ? `
            <tfoot>
                ${festivePricing.isEarlyBirdEligible && festivePricing.discountAmount > 0 ? `
                    <tr>
                        <td colspan="2" style="padding: 10px 14px 4px 14px; text-align: right; font-size: 13px; color: #666666;">Sous-total brut :</td>
                        <td style="padding: 10px 14px 4px 14px; text-align: right; font-size: 13px; color: #1A1A1A; white-space: nowrap;">${(festivePricing.rawTotal || 0).toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</td>
                    </tr>
                    <tr>
                        <td colspan="2" style="padding: 4px 14px 8px 14px; text-align: right; font-size: 12px; color: #B89327; font-weight: bold;">
                            Avantage réservation anticipée (-5%) :
                        </td>
                        <td style="padding: 4px 14px 8px 14px; text-align: right; font-size: 12px; color: #B89327; font-weight: bold; white-space: nowrap;">
                            - ${(festivePricing.discountAmount || 0).toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €
                        </td>
                    </tr>
                ` : ''}
                <tr style="border-top: 1px solid #E8E2D5;">
                    <td colspan="2" style="padding: 12px 14px; text-align: right; font-size: 14px; font-weight: bold; color: #1A1A1A;">Total final TTC :</td>
                    <td style="padding: 12px 14px; text-align: right; font-size: 16px; font-weight: bold; color: #1A1A1A; white-space: nowrap;">${(festivePricing.totalNet || 0).toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</td>
                </tr>
                ${festivePricing.validationMode === 'acompte_30' ? `
                    <tr style="background-color: #FAF6EB;">
                        <td colspan="2" style="padding: 10px 14px; text-align: right; font-size: 13px; font-weight: bold; color: #8A6D1F; border-top: 1px solid #E8D8A6;">
                            Acompte de 30 % à verser sous 48h :
                        </td>
                        <td style="padding: 10px 14px; text-align: right; font-size: 16px; color: #B89327; font-weight: bold; border-top: 1px solid #E8D8A6; white-space: nowrap;">
                            ${(festivePricing.depositAmount || 0).toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €
                        </td>
                    </tr>
                    ${includeRemainingBalanceRow ? `
                    <tr>
                        <td colspan="2" style="padding: 6px 14px 10px 14px; text-align: right; font-size: 11px; color: #777777;">Solde restant (au plus tard 7 jours avant le retrait) :</td>
                        <td style="padding: 6px 14px 10px 14px; text-align: right; font-size: 11px; color: #777777; white-space: nowrap;">${(festivePricing.remainingBalance || 0).toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</td>
                    </tr>` : ''}
                ` : `
                    <tr style="background-color: #FAF6EB;">
                        <td colspan="2" style="padding: 10px 14px; text-align: right; font-size: 13px; font-weight: bold; color: #8A6D1F; border-top: 1px solid #E8D8A6;">
                            Montant total (100 %) à verser sous 48h :
                        </td>
                        <td style="padding: 10px 14px; text-align: right; font-size: 16px; color: #B89327; font-weight: bold; border-top: 1px solid #E8D8A6; white-space: nowrap;">
                            ${(festivePricing.totalNet || 0).toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €
                        </td>
                    </tr>
                `}
            </tfoot>
        ` : `
            <tfoot>
                <tr style="border-top: 1px solid #E8E2D5;">
                    <td colspan="2" style="padding: 12px 14px; text-align: right; font-size: 14px; font-weight: bold; color: #1A1A1A;">Total TTC :</td>
                    <td style="padding: 12px 14px; text-align: right; font-size: 16px; font-weight: bold; color: #1A1A1A; white-space: nowrap;">${finalTotalPrice.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</td>
                </tr>
            </tfoot>
        `;

        const buildCartTableHTML = (includeRemainingBalanceRow: boolean) => `
            <div style="border: 1px solid #EFECE6; border-radius: 8px; overflow: hidden; margin: 12px 0 24px 0; background-color: #FFFFFF;">
                <table style="width: 100%; border-collapse: collapse; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                    <thead>
                        <tr style="background-color: #F7F5F0; border-bottom: 1px solid #E8E2D5;">
                            <th style="width: 65%; padding: 10px 14px; text-align: left; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #666666; font-weight: 700;">Article &amp; Composition</th>
                            <th style="width: 15%; padding: 10px 14px; text-align: center; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #666666; font-weight: 700;">Qté</th>
                            <th style="width: 20%; padding: 10px 14px; text-align: right; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #666666; font-weight: 700;">Prix</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${htmlCartDetails}
                    </tbody>
                    ${buildTableFooterHTML(includeRemainingBalanceRow)}
                </table>
            </div>
        `;

        const traiteurCartTableHTML = buildCartTableHTML(true);
        const clientCartTableHTML = buildCartTableHTML(false);

        // Date/heure réelle de soumission de la commande (fuseau horaire Belgique)
        const submittedAtFormatted = new Intl.DateTimeFormat('fr-BE', {
            dateStyle: 'long',
            timeStyle: 'short',
            timeZone: 'Europe/Brussels'
        }).format(new Date());

        // 3. Préparation et envoi groupé des emails via Resend (batch atomique : 1 seul appel API)
        if (resend) {
            try {
                const fromAddress = 'Traiteur Compère <contact@traiteur-compere.be>';
                const traiteurEmail = process.env.CONTACT_EMAIL || 'traiteurcompere@gmail.com';
                const safeSubjectDate = String(effectiveDateEvenement || dateSoumission || 'Fêtes')
                    .replace(/[\r\n]+/g, ' ')
                    .trim();
                const safeCreneauHtml = cleanCreneauRetrait
                    ? cleanCreneauRetrait.split(' | ').map(part => escapeHtml(part)).join('<br/>')
                    : '';

                // Email au Traiteur (Atelier)
                const emailTraiteur = {
                    from: fromAddress,
                    to: traiteurEmail,
                    replyTo: cleanMailInput,
                    subject: `[${formattedOrderNumber}] ${isFestiveOrder ? 'COMMANDE FETES' : 'COMMANDE PLATS'} - ${cleanNom} ${cleanPrenom} - ${safeSubjectDate}`,
                    html: `
                        <!DOCTYPE html>
                        <html lang="fr">
                        <head>
                            <meta charset="utf-8">
                            <title>Commande Atelier - ${escapeHtml(formattedOrderNumber)}</title>
                        </head>
                        <body style="margin: 0; padding: 0; background-color: #F7F5F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1A1A1A;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F7F5F0; padding: 30px 12px;">
                                <tr>
                                    <td align="center">
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 12px; border: 1px solid #E8E2D5; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.03);">
                                            <!-- EN-TETE ATELIER -->
                                            <tr>
                                                <td style="padding: 32px 32px 20px 32px; text-align: center; border-bottom: 1px solid #F0ECE4;">
                                                    <div style="font-size: 10px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #B89327; margin-bottom: 6px;">
                                                        COMMANDE ATELIER
                                                    </div>
                                                    <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: 700; letter-spacing: 2px; color: #1A1A1A; text-transform: uppercase;">
                                                        NOUVELLE COMMANDE ${escapeHtml(orderTitle.toUpperCase())}
                                                    </h1>
                                                    <div style="margin-top: 12px; display: inline-block; background-color: #F7F5F0; border: 1px solid #E8E2D5; border-radius: 9999px; padding: 5px 16px; font-size: 11px; font-weight: 700; letter-spacing: 1px; color: #1A1A1A;">
                                                        RÉFÉRENCE • ${escapeHtml(formattedOrderNumber)}
                                                    </div>
                                                </td>
                                            </tr>

                                            <!-- CORPS ATELIER -->
                                            <tr>
                                                <td style="padding: 28px 32px;">
                                                    <!-- BLOC INFOS CLIENT -->
                                                    <div style="background-color: #FBFBF9; border: 1px solid #EFECE6; border-radius: 8px; padding: 18px 20px; margin-bottom: 24px;">
                                                        <div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #B89327; margin-bottom: 12px;">
                                                            COORDONNÉES CLIENT &amp; MODALITÉS
                                                        </div>
                                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size: 13px; line-height: 1.6;">
                                                            <tr>
                                                                <td style="padding: 2px 0; width: 35%; color: #777777; font-size: 11px; text-transform: uppercase; font-weight: 600;">Client :</td>
                                                                <td style="padding: 2px 0; color: #1A1A1A; font-weight: 700;">${escapeHtml(cleanNomInput)} ${escapeHtml(cleanPrenomInput)}</td>
                                                            </tr>
                                                            <tr>
                                                                <td style="padding: 2px 0; width: 35%; color: #777777; font-size: 11px; text-transform: uppercase; font-weight: 600;">Email :</td>
                                                                <td style="padding: 2px 0; color: #1A1A1A;"><a href="mailto:${escapeHtml(cleanMailInput)}" style="color: #1A1A1A; text-decoration: none;">${escapeHtml(cleanMailInput)}</a></td>
                                                            </tr>
                                                            <tr>
                                                                <td style="padding: 2px 0; width: 35%; color: #777777; font-size: 11px; text-transform: uppercase; font-weight: 600;">Téléphone :</td>
                                                                <td style="padding: 2px 0; color: #1A1A1A;"><a href="tel:${escapeHtml(normalizedTel)}" style="color: #1A1A1A; text-decoration: none; font-weight: 600;">${escapeHtml(normalizedTel)}</a></td>
                                                            </tr>
                                                            ${Societe === 'Oui' ? `
                                                            <tr>
                                                                <td style="padding: 2px 0; width: 35%; color: #777777; font-size: 11px; text-transform: uppercase; font-weight: 600;">Société :</td>
                                                                <td style="padding: 2px 0; color: #1A1A1A; font-weight: 600;">${escapeHtml(String(Nom_Societe || '').trim() || 'Oui')}</td>
                                                            </tr>` : ''}
                                                            ${effectiveDateEvenement ? `
                                                            <tr>
                                                                <td style="padding: 4px 0; width: 35%; color: #777777; font-size: 11px; text-transform: uppercase; font-weight: 600;">Date du repas :</td>
                                                                <td style="padding: 4px 0; color: #B89327; font-weight: 700;">${escapeHtml(effectiveDateEvenement)}</td>
                                                            </tr>` : ''}
                                                            ${safeCreneauHtml ? `
                                                            <tr>
                                                                <td style="padding: 4px 0; width: 35%; color: #777777; font-size: 11px; text-transform: uppercase; font-weight: 600;">Retrait à l'atelier :</td>
                                                                <td style="padding: 4px 0; color: #1A1A1A; font-weight: 600; line-height: 1.45;">${safeCreneauHtml}</td>
                                                            </tr>` : ''}
                                                            <tr>
                                                                <td style="padding: 2px 0; width: 35%; color: #777777; font-size: 11px; text-transform: uppercase; font-weight: 600;">Date de saisie :</td>
                                                                <td style="padding: 2px 0; color: #555555;">${escapeHtml(submittedAtFormatted)}</td>
                                                            </tr>
                                                            ${isFestiveOrder ? `
                                                            <tr>
                                                                <td style="padding: 4px 0; width: 35%; color: #777777; font-size: 11px; text-transform: uppercase; font-weight: 600;">Mode choisi :</td>
                                                                <td style="padding: 4px 0; color: #1A1A1A; font-weight: 600;">
                                                                    ${festivePricing.validationMode === 'acompte_30'
                                                                        ? `Acompte 30% (${(festivePricing.depositAmount || 0).toFixed(2)} €) — Solde dû : ${(festivePricing.remainingBalance || 0).toFixed(2)} €`
                                                                        : `Totalité 100% (${(festivePricing.totalNet || 0).toFixed(2)} €)`}
                                                                </td>
                                                            </tr>` : ''}
                                                        </table>
                                                    </div>

                                                    <!-- DETAIL DU PANIER -->
                                                    <div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #B89327; margin-bottom: 8px;">
                                                        DÉTAIL DU PANIER
                                                    </div>
                                                    ${traiteurCartTableHTML}

                                                    <!-- PRODUCTION CUISINE -->
                                                    ${kitchenSummaryTableHTML}

                                                    ${details_projet ? `
                                                    <div style="background-color: #FAF6EB; border: 1px solid #E8D8A6; border-radius: 8px; padding: 16px; margin-top: 24px;">
                                                        <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #B89327; margin-bottom: 6px;">
                                                            REMARQUES DU CLIENT / ALLERGIES
                                                        </div>
                                                        <div style="font-size: 13px; color: #1A1A1A; line-height: 1.5; white-space: pre-line;">${escapeHtml(details_projet)}</div>
                                                    </div>` : ''}

                                                    ${isFestiveOrder && confirmPaymentUrl ? `
                                                    <!-- BOUTON DE VALIDATION PAIEMENT EN 1 CLIC (TRAITEUR) -->
                                                    <div style="margin-top: 28px; background-color: #F2F8F3; border: 2px solid #246131; border-radius: 10px; padding: 22px 20px; text-align: center;">
                                                        <div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #246131; margin-bottom: 8px;">
                                                            VALIDATION PAIEMENT EN 1 CLIC • STATUT : EN ATTENTE
                                                        </div>
                                                        <p style="margin: 0 0 12px 0; font-size: 13px; color: #1A1A1A; line-height: 1.5;">
                                                            Dès que le virement de <strong>${amountToPayNow.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</strong> apparaît sur votre compte bancaire, cliquez ci-dessous pour valider la commande et envoyer automatiquement l'e-mail de confirmation définitive au client :
                                                        </p>
                                                        <div style="margin: 0 0 16px 0; font-family: monospace; font-size: 12px; color: #3D5242; background-color: #FFFFFF; border: 1px solid #CBE2CB; border-radius: 6px; padding: 8px 10px; display: inline-block;">
                                                            Com. attendue : <strong>${escapeHtml(COMMUNICATION)}</strong>
                                                        </div>
                                                        <div>
                                                            <a href="${escapeHtml(confirmPaymentUrl)}"
                                                               style="display: inline-block; background-color: #246131; color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; font-weight: 700; padding: 14px 26px; border-radius: 9999px; text-decoration: none; box-shadow: 0 3px 10px rgba(36,97,49,0.28);">
                                                                ✓ Valider la réception du paiement (${amountToPayNow.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €)
                                                            </a>
                                                        </div>
                                                        <div style="margin-top: 12px; font-size: 11px; color: #666666; word-break: break-all;">
                                                            Lien direct : <a href="${escapeHtml(confirmPaymentUrl)}" style="color: #246131;">${escapeHtml(confirmPaymentUrl)}</a>
                                                        </div>
                                                    </div>` : ''}
                                                </td>
                                            </tr>

                                            <!-- PIED ATELIER -->
                                            <tr>
                                                <td style="padding: 18px 32px; background-color: #FAF9F6; border-top: 1px solid #F0ECE4; text-align: center; font-size: 11px; color: #888888;">
                                                    Système de commande Traiteur Compère • Atelier Rue Potay 3, Saint-Georges-sur-Meuse
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </body>
                        </html>
                    `
                };

                // E-mail n°1 au Client (Envoyé immédiatement à la soumission — En attente de règlement)
                const clientSubject = isFestiveOrder
                    ? 'Votre réservation Fêtes est enregistrée (En attente de règlement)'
                    : `Confirmation de votre réservation ${formattedOrderNumber} - Maison Compère`;

                const emailClient = {
                    from: fromAddress,
                    to: cleanMailInput,
                    replyTo: 'contact@traiteur-compere.be',
                    subject: clientSubject,
                    html: `
                        <!DOCTYPE html>
                        <html lang="fr">
                        <head>
                            <meta charset="utf-8">
                            <meta name="viewport" content="width=device-width, initial-scale=1.0">
                            <title>${escapeHtml(clientSubject)}</title>
                        </head>
                        <body style="margin: 0; padding: 0; background-color: #F7F5F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1A1A1A; -webkit-font-smoothing: antialiased;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F7F5F0; padding: 30px 12px;">
                                <tr>
                                    <td align="center">
                                        <!-- CARTE CENTRALE -->
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 12px; border: 1px solid #E8E2D5; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.03);">
                                            <!-- EN-TETE MAISON COMPERE -->
                                            <tr>
                                                <td style="padding: 36px 32px 24px 32px; text-align: center; border-bottom: 1px solid #F0ECE4;">
                                                    <h1 style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-size: 24px; font-weight: 700; letter-spacing: 3px; color: #1A1A1A; text-transform: uppercase;">
                                                        MAISON COMPÈRE
                                                    </h1>
                                                    <div style="margin-top: 6px; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #777777;">
                                                        Depuis 1821
                                                    </div>
                                                    <div style="width: 48px; height: 1px; background-color: #D4AF37; margin: 16px auto;"></div>
                                                    
                                                    <!-- BADGE STATUT -->
                                                    <div style="display: inline-block; background-color: #FAF6EB; border: 1px solid #E8D8A6; border-radius: 9999px; padding: 6px 18px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #8A6D1F;">
                                                        ${isFestiveOrder ? `EN ATTENTE DE RÈGLEMENT • N° ${escapeHtml(formattedOrderNumber)}` : `RÉSERVATION ENREGISTRÉE • N° ${escapeHtml(formattedOrderNumber)}`}
                                                    </div>
                                                </td>
                                            </tr>

                                            <!-- CORPS DU MESSAGE -->
                                            <tr>
                                                <td style="padding: 32px 32px 24px 32px;">
                                                    <p style="margin: 0 0 16px 0; font-size: 15px; color: #1A1A1A; line-height: 1.5;">
                                                        Bonjour <strong>${escapeHtml(cleanCapitalize(cleanPrenomInput))}</strong>,
                                                    </p>
                                                    <p style="margin: 0 0 24px 0; font-size: 14px; color: #555555; line-height: 1.6;">
                                                        Nous vous remercions chaleureusement pour votre commande. Votre réservation pour vos <strong>${escapeHtml(orderTitle)}</strong> a bien été enregistrée sous la référence <strong>${escapeHtml(formattedOrderNumber)}</strong>.
                                                    </p>

                                                    <!-- ENCART ACTION REQUISE (VIREMENT SOUS 48H) -->
                                                    <div style="background-color: #FAF6EB; border: 1px solid #E8D8A6; border-radius: 8px; padding: 20px; margin: 0 0 28px 0;">
                                                        <div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #B89327; margin-bottom: 6px;">
                                                            VALIDATION SOUS RÉSERVE DE VIREMENT SOUS 48H
                                                        </div>
                                                        <div style="font-size: 15px; font-weight: 700; color: #1A1A1A; margin-bottom: 8px;">
                                                            ${isFestiveOrder && festivePricing.validationMode === 'acompte_30'
                                                                ? `Acompte de 30 % à verser sous 48h : <span style="color: #B89327; font-size: 19px;">${(festivePricing.depositAmount || 0).toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</span>`
                                                                : `Règlement total à verser sous 48h : <span style="color: #B89327; font-size: 19px;">${amountToPayNow.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</span>`}
                                                        </div>
                                                        <p style="margin: 0; font-size: 13px; color: #555555; line-height: 1.55;">
                                                            ${isFestiveOrder
                                                                ? `Merci de bien vouloir effectuer votre virement sous <strong>48h</strong> à l'aide du QR code ou des coordonnées bancaires ci-dessous. Dès réception de votre paiement par notre atelier, vous recevrez un e-mail de confirmation définitive.`
                                                                : `Merci de bien vouloir effectuer votre virement sous 48h afin de valider définitivement votre réservation.`}
                                                        </p>
                                                    </div>

                                                    <!-- RENDEZ-VOUS DE RETRAIT & MODALITES -->
                                                    <div style="background-color: #FBFBF9; border: 1px solid #EFECE6; border-radius: 8px; padding: 20px; margin: 0 0 28px 0;">
                                                        <div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #B89327; margin-bottom: 14px;">
                                                            MODALITÉS DE RETRAIT
                                                        </div>
                                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size: 13px; line-height: 1.55;">
                                                            ${effectiveDateEvenement ? `
                                                            <tr>
                                                                <td style="padding: 4px 0; width: 38%; color: #777777; font-size: 11px; letter-spacing: 0.5px; text-transform: uppercase; vertical-align: top; font-weight: 600;">Date du repas :</td>
                                                                <td style="padding: 4px 0; color: #1A1A1A; font-weight: 600; vertical-align: top;">${escapeHtml(effectiveDateEvenement)}</td>
                                                            </tr>` : ''}
                                                            ${safeCreneauHtml ? `
                                                            <tr>
                                                                <td style="padding: 6px 0; width: 38%; color: #777777; font-size: 11px; letter-spacing: 0.5px; text-transform: uppercase; vertical-align: top; font-weight: 600;">Créneau de retrait :</td>
                                                                <td style="padding: 6px 0; color: #1A1A1A; font-weight: 600; vertical-align: top; line-height: 1.45;">${safeCreneauHtml}</td>
                                                            </tr>` : ''}
                                                            <tr>
                                                                <td style="padding: 6px 0; width: 38%; color: #777777; font-size: 11px; letter-spacing: 0.5px; text-transform: uppercase; vertical-align: top; font-weight: 600;">Lieu de retrait :</td>
                                                                <td style="padding: 6px 0; color: #1A1A1A; vertical-align: top;">
                                                                    Rue Potay 3, 4470 Saint-Georges-sur-Meuse
                                                                    <div style="margin-top: 4px;">
                                                                        <a href="https://maps.google.com/?q=Traiteur+Compere,+Rue+Potay+3,+4470+Saint-Georges-sur-Meuse,+Belgique" style="color: #B89327; font-size: 12px; text-decoration: none; font-weight: 600;">Itinéraire Google Maps →</a>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        </table>
                                                        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid #E8E2D5; font-size: 12px; color: #666666; font-style: italic; line-height: 1.5;">
                                                            « Toutes les explications nécessaires pour un réchauffage et un dressage parfaits vous seront fournies lors du retrait. »
                                                        </div>
                                                    </div>

                                                    <!-- RECAPITULATIF DE LA TABLE -->
                                                    <div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #B89327; margin-bottom: 8px;">
                                                        RÉCAPITULATIF DE VOTRE TABLE
                                                    </div>
                                                    ${clientCartTableHTML}

                                                    <!-- ENCART COORDONNEES BANCAIRES & QR CODE EPC -->
                                                    <div style="background-color: #FBFBF9; border: 1px solid #EFECE6; border-radius: 8px; padding: 22px; margin: 28px 0 20px 0;">
                                                        <div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #B89327; margin-bottom: 12px;">
                                                            QR CODE &amp; COORDONNÉES BANCAIRES POUR VIREMENT
                                                        </div>

                                                        <!-- QR CODE EPC SCANNABLE -->
                                                        <div style="text-align: center; background-color: #FFFFFF; border: 1px solid #E8E2D5; border-radius: 8px; padding: 18px; margin-bottom: 18px;">
                                                            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #1A1A1A; margin-bottom: 10px;">
                                                                Scanner avec votre application bancaire
                                                            </div>
                                                            <img src="${escapeHtml(epcQrUrl)}" width="180" height="180" alt="QR Code SEPA EPC - ${amountToPayNow.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €" style="display: block; margin: 0 auto; border-radius: 6px;" />
                                                            <div style="font-size: 12px; color: #777777; margin-top: 8px;">
                                                                Montant pré-rempli : <strong style="color: #B89327;">${amountToPayNow.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</strong> (virement sous 48h)
                                                            </div>
                                                        </div>

                                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size: 13px; line-height: 1.6;">
                                                            <tr>
                                                                <td style="padding: 3px 0; width: 38%; color: #777777; font-size: 11px; letter-spacing: 0.5px; text-transform: uppercase; font-weight: 600;">Bénéficiaire :</td>
                                                                <td style="padding: 3px 0; color: #1A1A1A; font-weight: 600;">${escapeHtml(BENEFICIAIRE)}</td>
                                                            </tr>
                                                            <tr>
                                                                <td style="padding: 5px 0; width: 38%; color: #777777; font-size: 11px; letter-spacing: 0.5px; text-transform: uppercase; font-weight: 600;">IBAN :</td>
                                                                <td style="padding: 5px 0;">
                                                                    <code style="font-family: monospace; font-size: 14px; font-weight: 700; color: #1A1A1A; background-color: #EDE8DF; padding: 3px 8px; border-radius: 4px; letter-spacing: 0.5px;">${escapeHtml(IBAN)}</code>
                                                                </td>
                                                            </tr>
                                                            <tr>
                                                                <td style="padding: 3px 0; width: 38%; color: #777777; font-size: 11px; letter-spacing: 0.5px; text-transform: uppercase; font-weight: 600;">BIC :</td>
                                                                <td style="padding: 3px 0; color: #1A1A1A; font-weight: 600;">${escapeHtml(BIC)}</td>
                                                            </tr>
                                                        </table>

                                                        <!-- COMMUNICATION OBLIGATOIRE MISE EN EVIDENCE -->
                                                        <div style="margin-top: 14px; padding: 12px 14px; background-color: #FAF6EB; border: 1px solid #E8D8A6; border-radius: 6px;">
                                                            <div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #B89327; margin-bottom: 4px;">
                                                                Communication obligatoire du virement :
                                                            </div>
                                                            <div style="font-family: monospace; font-size: 15px; font-weight: 700; color: #1A1A1A; letter-spacing: 0.5px;">
                                                                ${escapeHtml(COMMUNICATION)}
                                                            </div>
                                                        </div>

                                                        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid #E8E2D5; font-size: 14px; color: #1A1A1A;">
                                                            <strong>Montant à verser sous 48h :</strong> <span style="font-size: 18px; font-weight: 700; color: #B89327;">${amountToPayNow.toLocaleString('fr-BE', { minimumFractionDigits: 2 })} €</span>
                                                        </div>
                                                    </div>

                                                    <p style="margin: 24px 0 0 0; font-size: 13px; color: #666666; line-height: 1.5; text-align: center;">
                                                        Pour toute question concernant votre commande, vous pouvez joindre notre atelier au <a href="tel:+32468385082" style="color: #1A1A1A; font-weight: 600; text-decoration: none;">+32 468 38 50 82</a> ou par retour de cet email.
                                                    </p>
                                                </td>
                                            </tr>

                                            <!-- PIED DE CARTE MAISON COMPERE -->
                                            <tr>
                                                <td style="padding: 24px 32px 32px 32px; background-color: #FAF9F6; border-top: 1px solid #F0ECE4; text-align: center;">
                                                    <div style="font-family: 'Playfair Display', Georgia, serif; font-size: 16px; font-weight: 700; letter-spacing: 2px; color: #1A1A1A; text-transform: uppercase; margin-bottom: 6px;">
                                                        MAISON COMPÈRE
                                                    </div>
                                                    <div style="font-size: 12px; color: #777777; margin-bottom: 12px;">
                                                        Rue Potay 3, 4470 Saint-Georges-sur-Meuse, Belgique
                                                    </div>
                                                    <div style="font-size: 12px; color: #888888; line-height: 1.5; font-style: italic;">
                                                        L'équipe Traiteur Compère vous remercie de votre confiance et vous souhaite d'excellentes fêtes de fin d'année.
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </body>
                        </html>
                    `
                };

                const { error: errBatch } = await resend.batch.send([emailTraiteur, emailClient]);
                if (errBatch) {
                    console.error("Erreur Resend batch commande (traiteur + client) :", errBatch);
                }
            } catch (emailError) {
                console.error("Exception d'envoi d'email Resend (non bloquante) :", emailError);
            }
        }

        return NextResponse.json({
            success: true,
            totalPrice: totalNetPrice,
            amountToPayNow: amountToPayNow,
            orderNumber: formattedOrderNumber,
            message: 'Commande enregistrée avec succès'
        });

    } catch (error: unknown) {
        console.error("Erreur critique lors de la création de la commande :", error);
        return NextResponse.json({
            success: false,
            error: 'Erreur interne du serveur lors de la validation de la commande.'
        }, { status: 500 });
    }
}
