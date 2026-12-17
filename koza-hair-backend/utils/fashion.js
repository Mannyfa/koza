// Opevicky Fashion & Accessories: thrifted clothing for women and men, plus jewellery.
// Every piece is one of a kind, so each listing has exactly one in stock.
// Keep these lists in step with koza-admin-panel/src/config.js and koza-frontend/src/config/fashion.js.

const FASHION_STORE = 'fashion';
const SECTION_NAME = 'Opevicky Fashion & Accessories';

const FASHION_DEPARTMENTS = {
    Women: ['Tops', 'Dresses', 'Skirts', 'Trousers & Jeans', 'Jackets & Outerwear', 'Shoes', 'Bags'],
    Men: ['Shirts & Tops', 'Trousers & Jeans', 'Jackets & Outerwear', 'Shoes'],
    Jewellery: ['Necklaces', 'Earrings', 'Bracelets', 'Rings', 'Watches'],
};

const FASHION_CONDITIONS = ['New with tags', 'Like new', 'Very good', 'Good'];

/** How long an item is kept for a shopper who has opened the payment window. */
const HOLD_MINUTES = 15;

const MAX_MEASUREMENTS = 10;

const isFashion = (product) => Boolean(product) && product.store === FASHION_STORE;

const pick = (value, list) => list.find((v) => v.toLowerCase() === String(value || '').trim().toLowerCase()) || '';
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** Measurements arrive from the admin form as JSON text: [{ label: 'Chest', value: '40 in' }]. */
const cleanMeasurements = (value) => {
    let list = value;
    if (typeof value === 'string') {
        try { list = JSON.parse(value || '[]'); } catch { list = []; }
    }
    if (!Array.isArray(list)) return [];
    return list
        .map((m) => ({ label: text(m && m.label, 40), value: text(m && m.value, 40) }))
        .filter((m) => m.label && m.value)
        .slice(0, MAX_MEASUREMENTS);
};

/**
 * The fashion-only fields from an admin form, cleaned. Only keys that were sent are
 * returned, so an edit never wipes a field the form left out.
 * Throws an Error with a readable message when the department or category is wrong.
 */
const cleanFashionFields = (body = {}, { requireAll = false } = {}) => {
    const out = {};
    if (body.department !== undefined || requireAll) {
        out.department = pick(body.department, Object.keys(FASHION_DEPARTMENTS));
        if (!out.department) throw new Error('Choose a department: Women, Men or Jewellery.');
    }
    if (body.category !== undefined || requireAll) {
        const department = out.department || pick(body.department, Object.keys(FASHION_DEPARTMENTS));
        const allowed = department ? FASHION_DEPARTMENTS[department] : Object.values(FASHION_DEPARTMENTS).flat();
        out.category = pick(body.category, allowed);
        if (!out.category) throw new Error(`Choose a category for ${department || 'this item'}.`);
    }
    if (body.condition !== undefined || requireAll) {
        out.condition = pick(body.condition, FASHION_CONDITIONS);
        if (!out.condition) throw new Error('Choose the item\'s condition.');
    }
    if (body.size !== undefined) out.size = text(body.size, 30);
    if (body.brand !== undefined) out.brand = text(body.brand, 60);
    if (body.colour !== undefined) out.colour = text(body.colour, 40);
    if (body.material !== undefined) out.material = text(body.material, 60);
    if (body.flaws !== undefined) out.flaws = text(body.flaws, 500);
    if (body.measurements !== undefined) out.measurements = cleanMeasurements(body.measurements);
    return out;
};

module.exports = {
    FASHION_STORE, SECTION_NAME, FASHION_DEPARTMENTS, FASHION_CONDITIONS, HOLD_MINUTES,
    isFashion, cleanFashionFields, cleanMeasurements,
};
