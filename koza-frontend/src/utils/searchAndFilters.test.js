import { searchProducts } from './search';
import { applyFilters, DEFAULT_FILTERS, getCategoryCounts } from './filters';

const products = [
    { id: '1', name: 'Khamrah Dukhan by Lattafa', category: 'Perfume', bottleSize: '100ml', price: 42000, description: 'Smoky oud and spice', stockAmount: 4 },
    { id: '2', name: 'Liora Reed Diffuser', category: 'Diffuser', bottleSize: '100ml', price: 12000, description: 'Calming home scent', stockAmount: 50, discountPercentage: 10 },
    { id: '3', name: 'Scented Candle', category: 'Scented Candle', bottleSize: '200g', price: 25000, description: 'Vanilla and oud notes', stockAmount: 0 },
    { id: '4', name: 'Oud Royale', category: 'Perfume', bottleSize: '50ml', price: 30000, description: '', stockAmount: 3, isOutOfStock: true },
];

describe('searchProducts', () => {
    test('ranks name matches above description matches, in-stock first', () => {
        expect(searchProducts(products, 'oud').map((p) => p.id)).toEqual(['1', '4', '3']);
    });
    test('every word must match, across fields', () => {
        expect(searchProducts(products, 'perfume 100ml').map((p) => p.id)).toEqual(['1']);
        expect(searchProducts(products, 'diffuser vanilla')).toEqual([]);
    });
    test('is case- and punctuation-insensitive and respects the limit', () => {
        expect(searchProducts(products, '  LIORA!! ').map((p) => p.id)).toEqual(['2']);
        expect(searchProducts(products, 'ml', 1)).toHaveLength(1);
        expect(searchProducts(products, '   ')).toEqual([]);
    });
});

describe('shop filters', () => {
    test('category counts only list categories in use', () => {
        expect(getCategoryCounts(products)).toEqual([
            { name: 'Diffuser', count: 1 }, { name: 'Perfume', count: 2 }, { name: 'Scented Candle', count: 1 },
        ]);
    });
    test('category, in-stock and on-sale filters', () => {
        expect(applyFilters(products, { ...DEFAULT_FILTERS, category: 'Perfume' }).map((p) => p.id)).toEqual(['1', '4']);
        expect(applyFilters(products, { ...DEFAULT_FILTERS, inStockOnly: true }).map((p) => p.id)).toEqual(['1', '2']);
        expect(applyFilters(products, { ...DEFAULT_FILTERS, onSaleOnly: true }).map((p) => p.id)).toEqual(['2']);
    });
    test('sorting uses the discounted price and always puts sold-out last', () => {
        expect(applyFilters(products, { ...DEFAULT_FILTERS, sort: 'price-asc' }).map((p) => p.id)).toEqual(['2', '1', '3', '4']);
        expect(applyFilters(products, { ...DEFAULT_FILTERS, sort: 'price-desc' }).map((p) => p.id)).toEqual(['1', '2', '4', '3']);
        expect(applyFilters(products, DEFAULT_FILTERS).map((p) => p.id)).toEqual(['1', '2', '3', '4']);
        expect(products.map((p) => p.id)).toEqual(['1', '2', '3', '4']); // input not mutated
    });
});

describe('sold-out products come last', () => {
    const { inStockFirst } = require('./formatters');
    const items = [
        { id: 'a', name: 'Amber', price: 100, isOutOfStock: true },
        { id: 'b', name: 'Bloom', price: 300 },
        { id: 'c', name: 'Cedar', price: 200, stockAmount: 0 },
        { id: 'd', name: 'Dusk', price: 50 },
    ];
    const ids = (list) => list.map((p) => p.id).join('');

    test('keeps the catalogue order otherwise (home page)', () => {
        expect(ids(inStockFirst(items))).toBe('bdac');
        expect(ids(items)).toBe('abcd'); // input untouched
    });

    test('applies under every shop sort', () => {
        const run = (sort) => ids(applyFilters(items, { ...DEFAULT_FILTERS, sort }));
        expect(run('featured')).toBe('bdac');
        expect(run('price-asc')).toBe('dbac');
        expect(run('price-desc')).toBe('bdca');
        expect(run('name-asc')).toBe('bdac');
    });

    test('search shows matches in stock first', () => {
        expect(ids(searchProducts(items, 'd'))).toBe('dc'); // Cedar matches, but is sold out
    });
});

test('out-of-stock filter shows only sold-out products', () => {
    const items = [
        { id: 'a', name: 'Amber', price: 100, isOutOfStock: true },
        { id: 'b', name: 'Bloom', price: 300 },
        { id: 'c', name: 'Cedar', price: 200, stockAmount: 0 },
    ];
    expect(applyFilters(items, { ...DEFAULT_FILTERS, outOfStockOnly: true }).map((p) => p.id)).toEqual(['a', 'c']);
});
