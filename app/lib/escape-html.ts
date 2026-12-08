/**
 * Échappe les caractères spéciaux HTML pour prévenir toute injection HTML/XSS
 * dans les e-mails transactionnels et les rendus HTML serveur.
 */
export function escapeHtml(input: unknown): string {
    return String(input ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Valide strictement le format d'une adresse e-mail côté serveur
 * (bloque les retours à la ligne, balises chevrons et formats invalides).
 */
export function isValidEmailAddress(email: unknown): boolean {
    if (typeof email !== 'string') return false;
    const trimmed = email.trim();
    if (!trimmed || trimmed.length > 254) return false;
    if (/[\r\n\0]/.test(trimmed)) return false;
    return /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[a-zA-Z]{2,}$/.test(trimmed);
}
