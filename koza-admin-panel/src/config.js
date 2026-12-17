export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'https://koza-2fkh.onrender.com';
export const API_URL = `${API_BASE_URL}/api`;

// Fallback only: the live list comes from the backend (GET /api/products/categories),
// so new categories are added in one place (koza-hair-backend/utils/categories.js).
export const PRODUCT_CATEGORIES = [
    'Perfume', 'Perfume Oil', 'Body Mist', 'Body Spray', 'Roll On', 'Scented Candle', 'Diffuser',
    'Car Diffuser', 'Room Spray', 'Home Decor & Accessories', 'Gift Set', 'Other',
];

// --- Opevicky Fashion & Accessories (one-of-a-kind thrifted pieces) ---
// Fallback only: the live lists come from GET /api/products/categories (koza-hair-backend/utils/fashion.js)
export const FASHION_SECTION_NAME = 'Opevicky Fashion & Accessories';
export const FASHION_DEPARTMENTS = {
    Women: ['Tops', 'Dresses', 'Skirts', 'Trousers & Jeans', 'Jackets & Outerwear', 'Shoes', 'Bags'],
    Men: ['Shirts & Tops', 'Trousers & Jeans', 'Jackets & Outerwear', 'Shoes'],
    Jewellery: ['Necklaces', 'Earrings', 'Bracelets', 'Rings', 'Watches'],
};
export const FASHION_CONDITIONS = ['New with tags', 'Like new', 'Very good', 'Good'];

/** Measurements suggested for each kind of item (the admin can add or remove rows). */
export const measurementPreset = (department, category) => {
    if (department === 'Jewellery') return category === 'Rings' ? ['Ring size'] : ['Length'];
    if (/Trousers|Skirts/.test(category)) return ['Waist', 'Hips', 'Length'];
    if (/Shoes/.test(category)) return ['Insole length'];
    if (/Bags/.test(category)) return ['Width', 'Height', 'Depth'];
    if (/Dresses/.test(category)) return ['Bust', 'Waist', 'Hips', 'Length'];
    return ['Chest', 'Shoulders', 'Sleeve', 'Length'];
};

// The customer-facing website, for the "Preview on website" link
export const STOREFRONT_URL = process.env.REACT_APP_STOREFRONT_URL || 'https://opevickyscents.com.ng';

export const ORDER_STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

export const STATUS_STYLES = {
    Processing: 'bg-amber-100 text-amber-700',
    Shipped: 'bg-blue-100 text-blue-700',
    Delivered: 'bg-green-100 text-green-700',
    Cancelled: 'bg-red-100 text-red-700',
};

// Course enrollments ("Learn with Opevicky"); must match the backend's utils/courses.js
export const ENROLLMENT_STATUSES = ['Paid', 'Contacted', 'Completed', 'Refunded'];
export const ENROLLMENT_STATUS_STYLES = {
    Paid: 'bg-amber-100 text-amber-700',
    Contacted: 'bg-blue-100 text-blue-700',
    Completed: 'bg-green-100 text-green-700',
    Refunded: 'bg-red-100 text-red-700',
};

export const canManage = (role) => role === 'superadmin' || role === 'manager';
