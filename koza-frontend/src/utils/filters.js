import { byStock, getEffectivePrice, isOutOfStock } from './formatters';

export const SORT_OPTIONS = [
    { value: 'featured', label: 'Featured' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'name-asc', label: 'Name: A to Z' },
    { value: 'discount', label: 'Biggest Discount' },
];

export const DEFAULT_FILTERS = { category: 'All', sort: 'featured', inStockOnly: false, outOfStockOnly: false, onSaleOnly: false };

/** Categories that actually have products, in a stable order, with counts. */
export const getCategoryCounts = (products) => {
    const counts = new Map();
    for (const p of products) {
        if (p.category) counts.set(p.category, (counts.get(p.category) || 0) + 1);
    }
    return [...counts.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([name, count]) => ({ name, count }));
};

/** Applies category / stock / sale filters, then sorting. Never mutates the input. */
export const applyFilters = (products, { category, sort, inStockOnly, outOfStockOnly, onSaleOnly }) => {
    let list = products.filter((p) =>
        (category === 'All' || p.category === category) &&
        (!inStockOnly || !isOutOfStock(p)) &&
        (!outOfStockOnly || isOutOfStock(p)) &&
        (!onSaleOnly || p.discountPercentage > 0)
    );

    const byPrice = (a, b) => getEffectivePrice(a) - getEffectivePrice(b);
    const orderings = {
        'price-asc': byPrice,
        'price-desc': (a, b) => byPrice(b, a),
        'name-asc': (a, b) => a.name.localeCompare(b.name),
        discount: (a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0),
    };
    const order = orderings[sort] || (() => 0); // featured: keep catalogue order
    // Whatever the sort, sold-out products always come after the ones customers can buy
    return [...list].sort((a, b) => byStock(a, b) || order(a, b));
};
