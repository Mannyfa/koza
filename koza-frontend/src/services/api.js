import { API_URL, STORAGE_KEYS } from '../config/constants';
import { isFashionPreview } from '../config/fashion';
import { inStockFirst } from '../utils/formatters';
import { getItem } from '../utils/storage';

const getToken = () => getItem(STORAGE_KEYS.TOKEN);

const authHeaders = () => {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Thin fetch wrapper: sends JSON, parses JSON, and throws an Error carrying
 * the server's `message` when the response is not ok.
 */
const request = async (endpoint, { method = 'GET', body, auth = false } = {}) => {
    const headers = {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(auth && authHeaders()),
    };

    const response = await fetch(`${API_URL}${endpoint}`, {
        method,
        headers,
        ...(body !== undefined && { body: JSON.stringify(body) }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(data.message || `HTTP error! status: ${response.status}`);
        error.status = response.status;
        error.data = data;
        throw error;
    }
    return data;
};

// --- Products ---
// Sold-out products go to the end of every list (home page, shop, related products)
const normaliseProducts = (products) =>
    inStockFirst(products
        .filter((product) => product.isActive !== false)
        .map((product) => ({ ...product, id: product._id || product.id })));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Live catalogue from the API. Retries with growing pauses because the free
 * Render server can take up to a minute to wake up.
 */
export const fetchProducts = async ({ attempts = 4, timeoutMs = 45000 } = {}) => {
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            // Fashion items are only sent once that section has launched, or in the admin's preview
            const response = await fetch(`${API_URL}/products${isFashionPreview() ? '?preview=1' : ''}`, { signal: controller.signal });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();
            return normaliseProducts(data.data.products);
        } catch (error) {
            lastError = error.name === 'AbortError' ? new Error('The product server took too long to respond.') : error;
            if (attempt < attempts) await wait(2000 * attempt);
        } finally {
            clearTimeout(timer);
        }
    }
    throw lastError;
};

/**
 * Catalogue snapshot written at build time (public/products-snapshot.json) and
 * served from Vercel's CDN. Loads instantly even while the API is waking up.
 * Returns [] when there is no snapshot (e.g. local development).
 */
export const fetchProductSnapshot = async () => {
    try {
        const response = await fetch('/products-snapshot.json', { cache: 'no-cache' });
        if (!response.ok || !(response.headers.get('content-type') || '').includes('json')) return [];
        const data = await response.json();
        return Array.isArray(data.products) ? normaliseProducts(data.products) : [];
    } catch {
        return [];
    }
};

/** { fashionLaunched }: whether Opevicky Fashion & Accessories is open or still "coming soon". */
export const fetchSiteSettings = async () => {
    try {
        const data = await request('/site-settings');
        return { fashionLaunched: data.fashionLaunched === true };
    } catch {
        return { fashionLaunched: false };
    }
};

export const submitReview = (productId, { rating, text }) =>
    request(`/products/${productId}/reviews`, { method: 'POST', body: { rating, text }, auth: true });

// --- Auth ---
export const login = (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } });

export const register = (email, password) =>
    request('/auth/register', { method: 'POST', body: { email, password } });

export const forgotPassword = (email) =>
    request('/auth/forgot-password', { method: 'POST', body: { email } });

export const resetPassword = (email, code, newPassword) =>
    request('/auth/reset-password', { method: 'POST', body: { email, code, newPassword } });

// --- User ---
export const updateWishlist = (wishlist) =>
    request('/users/wishlist', { method: 'PUT', body: { wishlist }, auth: true });

// --- Orders & Payments ---
export const fetchMyOrders = async () => {
    if (!getToken()) return [];
    const data = await request('/orders/my-orders', { auth: true });
    return Array.isArray(data) ? data : (data.orders || data.data || []);
};

export const verifyPayment = (reference, cart, customer) =>
    request('/payments/verify', { method: 'POST', body: { reference, cart, customer }, auth: true });

/**
 * Asks the server to price the cart and confirm every item is in stock, before paying.
 * One-of-a-kind fashion pieces are also held for this shopper (`holdToken`) for 15 minutes.
 */
export const validateCart = (cart, holdToken) =>
    request('/orders/validate-cart', { method: 'POST', body: { cart, holdToken } });

/** The payment window was closed without paying: let other shoppers have the held pieces. */
export const releaseHold = (holdToken) =>
    request('/orders/release-hold', { method: 'POST', body: { holdToken } }).catch(() => {});

// --- Training courses ("Learn with Opevicky") ---
/** The fee the server will charge (in Naira) for a course and class format. */
export const fetchCoursePrice = async (courseId, format) => {
    const { courses } = await request('/courses');
    const course = (courses || []).find((c) => c.id === courseId);
    const amount = course && course.prices && course.prices[format];
    if (!amount) throw new Error('This course is not available right now. Please refresh the page or enroll via WhatsApp.');
    return amount;
};

export const verifyEnrollment = (reference, courseId, format, student) =>
    request('/enrollments/verify', { method: 'POST', body: { reference, courseId, format, student } });

// --- Guest order tracking & contact ---
export const trackOrder = (email, orderNumber) =>
    request('/orders/track', { method: 'POST', body: { email, orderNumber } });

/** Signed-in customer cancels one of their orders (only before dispatch). */
export const cancelMyOrder = (orderId, reason) =>
    request(`/orders/${orderId}/cancel`, { method: 'POST', body: { reason }, auth: true });

/** Guest cancels using the same details as order tracking. */
export const cancelTrackedOrder = (email, orderNumber, reason) =>
    request('/orders/track/cancel', { method: 'POST', body: { email, orderNumber, reason } });

export const sendContactMessage = (message) =>
    request('/contact', { method: 'POST', body: message });
