import React, { useMemo, useState } from 'react';
import { isFashion } from '../../config/fashion';
import { getEffectivePrice, isOutOfStock } from '../../utils/formatters';
import ProductGrid from '../product/ProductGrid';

const PICK_COUNT = 4;

export const GIFT_TABS = [
    { id: 'under20', label: 'Under ₦20,000', match: (price) => price < 20000 },
    { id: 'under50', label: 'Under ₦50,000', match: (price) => price < 50000 },
    { id: 'luxury', label: 'Luxury Gifts', match: (price) => price >= 50000 },
];

/** Up to four in-stock perfumes for a tab, most expensive first (fashion pieces are never gifts). */
export const pickGifts = (products, tabId) => {
    const tab = GIFT_TABS.find((t) => t.id === tabId) || GIFT_TABS[0];
    return products
        .filter((p) => !isFashion(p) && p.isActive !== false && !isOutOfStock(p) && (p.stockAmount === undefined || p.stockAmount > 0))
        .filter((p) => tab.match(getEffectivePrice(p)))
        .sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a))
        .slice(0, PICK_COUNT);
};

const HEADINGS = {
    christmas: { title: 'Christmas Gift Picks', sub: 'Thoughtful scents for everyone on your list, whatever the budget.' },
    newyear: { title: 'New Year Treats', sub: 'Begin the year with a fragrance worth remembering.' },
};

/** Budget-based gift ideas shown on the home page during the festive season. */
const GiftPicks = ({ season, products, loading, onProductClick, onNavigate, onToggleWishlist, wishlist }) => {
    const [tabId, setTabId] = useState(GIFT_TABS[0].id);
    const picks = useMemo(() => pickGifts(products || [], tabId), [products, tabId]);
    const copy = HEADINGS[season];
    if (!copy) return null;

    return (
        <section aria-labelledby="gift-picks-heading" className="py-24 px-6 lg:px-12 max-w-screen-2xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 mb-12 border-b border-gray-200 dark:border-gray-800 pb-8">
                <div>
                    <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-[#D4AF37] mb-4">
                        <span aria-hidden="true" className="inline-block h-2 w-3 bg-[#D4AF37] rounded-sm" />
                        The gift edit
                    </p>
                    <h2 id="gift-picks-heading" className="text-3xl md:text-4xl font-medium text-[#111] dark:text-white tracking-tight">{copy.title}</h2>
                    <p className="text-sm text-gray-500 mt-3 max-w-md">{copy.sub}</p>
                </div>
                <div role="tablist" aria-label="Gift budget" className="flex flex-wrap gap-2">
                    {GIFT_TABS.map((tab) => {
                        const selected = tab.id === tabId;
                        return (
                            <button
                                key={tab.id} role="tab" aria-selected={selected} onClick={() => setTabId(tab.id)}
                                className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.15em] border transition-colors ${
                                    selected
                                        ? 'bg-[#111] text-white border-[#111] dark:bg-white dark:text-[#111] dark:border-white'
                                        : 'border-gray-300 text-[#111] hover:border-[#D4AF37] dark:border-gray-700 dark:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {!loading && picks.length === 0 ? (
                <p className="text-center text-sm text-gray-500 py-12">New gifts are on their way.</p>
            ) : (
                <ProductGrid
                    key={tabId}
                    products={picks}
                    loading={loading}
                    skeletonCount={PICK_COUNT}
                    onProductClick={onProductClick}
                    onToggleWishlist={onToggleWishlist}
                    wishlist={wishlist}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-16"
                />
            )}

            <div className="mt-12 text-center">
                <button onClick={() => onNavigate('shop')} className="text-xs font-bold tracking-[0.2em] uppercase text-[#111] dark:text-gray-400 hover:opacity-50 transition-opacity">
                    Shop all gifts →
                </button>
            </div>
        </section>
    );
};

export default GiftPicks;
