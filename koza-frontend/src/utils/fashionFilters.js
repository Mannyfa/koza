// Filters and sorting for Opevicky Fashion & Accessories. Sold pieces always go last.
import { FASHION_CONDITIONS, isFashion } from '../config/fashion';
import { byStock, getEffectivePrice } from './formatters';

export const PRICE_BANDS = [
    { value: 'all', label: 'Any price' },
    { value: 'under-5000', label: 'Under ₦5,000', min: 0, max: 4999.99 },
    { value: '5000-10000', label: '₦5,000 – ₦10,000', min: 5000, max: 10000 },
    { value: '10000-20000', label: '₦10,000 – ₦20,000', min: 10000.01, max: 20000 },
    { value: 'over-20000', label: 'Over ₦20,000', min: 20000.01, max: Infinity },
];

export const FASHION_SORTS = [
    { value: 'newest', label: 'Newest' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
];

export const DEFAULT_FASHION_FILTERS = { category: 'All', size: 'All', condition: 'All', price: 'all', sort: 'newest', availableOnly: false };

const isSold = (p) => !(p.stockAmount > 0) || p.isOutOfStock === true;
const ORDER = {
    newest: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    'price-asc': (a, b) => getEffectivePrice(a) - getEffectivePrice(b),
    'price-desc': (a, b) => getEffectivePrice(b) - getEffectivePrice(a),
};

/** Fashion pieces in `department` ('' for all), filtered and sorted. */
export const applyFashionFilters = (products, department, filters) => {
    const band = PRICE_BANDS.find((b) => b.value === filters.price);
    return products
        .filter((p) => isFashion(p)
            && (!department || p.department === department)
            && (filters.category === 'All' || p.category === filters.category)
            && (filters.size === 'All' || String(p.size || '').trim().toLowerCase() === filters.size.toLowerCase())
            && (filters.condition === 'All' || p.condition === filters.condition)
            && (!band || band.value === 'all' || (getEffectivePrice(p) >= band.min && getEffectivePrice(p) <= band.max))
            && (!filters.availableOnly || !isSold(p)))
        .sort((a, b) => byStock(a, b) || (ORDER[filters.sort] || ORDER.newest)(a, b));
};

/** Sizes that exist in this department, in a sensible order (letters, then numbers). */
export const sizeOptions = (products, department) => {
    const LETTERS = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];
    const sizes = [...new Set(products
        .filter((p) => isFashion(p) && (!department || p.department === department) && p.size)
        .map((p) => String(p.size).trim()))];
    const rank = (s) => {
        const i = LETTERS.indexOf(s.toUpperCase());
        if (i >= 0) return [0, i];
        const n = parseFloat(s.replace(/[^0-9.]/g, ''));
        return Number.isNaN(n) ? [2, 0] : [1, n];
    };
    return sizes.sort((a, b) => {
        const [ga, va] = rank(a);
        const [gb, vb] = rank(b);
        return ga - gb || va - vb || a.localeCompare(b);
    });
};

/** Conditions in grade order that exist in this department. */
export const conditionOptions = (products, department) => {
    const present = new Set(products.filter((p) => isFashion(p) && (!department || p.department === department)).map((p) => p.condition));
    return FASHION_CONDITIONS.map((c) => c.name).filter((name) => present.has(name));
};
