// Opevicky Fashion & Accessories: one-of-a-kind thrifted clothing for women and men, plus jewellery.
// Keep the lists in step with koza-hair-backend/utils/fashion.js.
import { getItem, setItem } from '../utils/storage';

export const FASHION_NAME = 'Opevicky Fashion & Accessories';
export const FASHION_TAGLINE = 'Hand-picked thrifted fashion for women and men, plus jewellery. Every piece is one of a kind.';

/** Page name and address for each department, e.g. navigate('fashion/women') → /fashion/women. */
export const FASHION_DEPARTMENTS = [
    { name: 'Women', page: 'fashion/women', blurb: 'Dresses, tops, skirts, denim, jackets, shoes and bags.' },
    { name: 'Men', page: 'fashion/men', blurb: 'Shirts, trousers, denim, jackets and shoes.' },
    { name: 'Jewellery', page: 'fashion/jewellery', blurb: 'Necklaces, earrings, bracelets, rings and watches.' },
];

export const FASHION_CATEGORIES = {
    Women: ['Tops', 'Dresses', 'Skirts', 'Trousers & Jeans', 'Jackets & Outerwear', 'Shoes', 'Bags'],
    Men: ['Shirts & Tops', 'Trousers & Jeans', 'Jackets & Outerwear', 'Shoes'],
    Jewellery: ['Necklaces', 'Earrings', 'Bracelets', 'Rings', 'Watches'],
};

/** Condition grades, best first, with what each one means for the customer. */
export const FASHION_CONDITIONS = [
    { name: 'New with tags', meaning: 'Never worn, with the original tags still attached.' },
    { name: 'Like new', meaning: 'Worn once or twice. No signs of wear.' },
    { name: 'Very good', meaning: 'Lightly worn and well cared for, with no flaws worth noting.' },
    { name: 'Good', meaning: 'Visible wear or small flaws, all described and photographed.' },
];
export const conditionMeaning = (name) => (FASHION_CONDITIONS.find((c) => c.name === name) || {}).meaning || '';

export const isFashion = (product) => Boolean(product) && product.store === 'fashion';

/** 'women' | 'men' | 'jewellery' | '' from a page name such as 'fashion/women'. */
export const departmentFromPage = (page = '') => {
    const slug = String(page).split('/')[1] || '';
    const match = FASHION_DEPARTMENTS.find((d) => d.name.toLowerCase() === slug.toLowerCase());
    return match ? match.name : '';
};

export const isFashionPage = (page = '') => page === 'fashion' || String(page).startsWith('fashion/');

// --- Preview ---
// While the section is "coming soon", the admin panel's "Preview on website" link opens
// /fashion?preview=1. The preview lasts for this browser tab only.
const PREVIEW_KEY = 'fashionPreview';

export const startFashionPreviewFromUrl = () => {
    try {
        if (new URLSearchParams(window.location.search).get('preview') === '1' && isFashionPage(window.location.pathname.slice(1))) {
            sessionStorage.setItem(PREVIEW_KEY, '1');
            window.history.replaceState({}, '', window.location.pathname); // tidy the address
        }
    } catch { /* storage unavailable */ }
};

export const isFashionPreview = () => {
    try { return sessionStorage.getItem(PREVIEW_KEY) === '1'; } catch { return false; }
};

// --- Checkout holds ---
// A random id for this browser, so the server can hold one-of-a-kind pieces for this
// shopper while their payment window is open (and not block them on a retry).
const HOLD_KEY = 'checkoutHoldToken';

export const getHoldToken = () => {
    let token = getItem(HOLD_KEY);
    if (!token || !/^[A-Za-z0-9_-]{16,64}$/.test(token)) {
        const bytes = new Uint8Array(16);
        (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(bytes) : bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); });
        token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        setItem(HOLD_KEY, token);
    }
    return token;
};

// --- Announcement banner ---
const BANNER_KEY = 'fashionBannerDismissed';
export const isBannerDismissed = (launched) => getItem(BANNER_KEY) === (launched ? 'launched' : 'soon');
export const dismissBanner = (launched) => setItem(BANNER_KEY, launched ? 'launched' : 'soon');
