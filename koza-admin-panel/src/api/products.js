import { api } from './client';

/**
 * Every product, perfumes and Opevicky Fashion & Accessories pieces alike. `preview=1` includes
 * fashion items while the section is still "coming soon". Shared by the Products and Fashion
 * pages through the same cache key ('products'), so a change on one shows on the other.
 */
export const loadProducts = async () => (await api('/products?preview=1', { auth: false })).data.products;

export const isFashion = (product) => product && product.store === 'fashion';
