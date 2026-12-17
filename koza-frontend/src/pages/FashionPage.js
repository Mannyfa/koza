import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { pageMotionProps } from '../animations/variants';
import Pagination from '../components/common/Pagination';
import FashionComingSoon from '../components/fashion/FashionComingSoon';
import ProductGrid from '../components/product/ProductGrid';
import { FASHION_CATEGORIES, FASHION_DEPARTMENTS, FASHION_NAME, FASHION_TAGLINE, departmentFromPage, isFashion } from '../config/fashion';
import usePagination from '../hooks/usePagination';
import { card, linkUnderline, pageShell } from '../styles/classNames';
import {
    applyFashionFilters, conditionOptions, DEFAULT_FASHION_FILTERS, FASHION_SORTS, PRICE_BANDS, sizeOptions,
} from '../utils/fashionFilters';

const selectBox = 'h-11 w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111] text-[10px] font-bold uppercase tracking-[0.15em] text-[#111] dark:text-white rounded-none pl-3 pr-8 focus:ring-0 focus:border-[#111] dark:focus:border-white';

const Select = ({ id, label, value, onChange, children }) => (
    <div>
        <label htmlFor={id} className="block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 mb-2">{label}</label>
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={selectBox}>{children}</select>
    </div>
);

/**
 * Opevicky Fashion & Accessories: /fashion, /fashion/women, /fashion/men, /fashion/jewellery.
 * Shows the Coming Soon page until the section is launched (or in the admin's preview).
 */
const FashionPage = ({ page, isOpen, isPreview, allProducts, loading, onNavigate, onProductClick, onToggleWishlist, currentUser }) => {
    const department = departmentFromPage(page);
    const [filters, setFilters] = useState(DEFAULT_FASHION_FILTERS);
    const set = (patch) => setFilters((f) => ({ ...f, ...patch }));

    const items = useMemo(() => allProducts.filter(isFashion), [allProducts]);
    const filtered = useMemo(() => applyFashionFilters(items, department, filters), [items, department, filters]);
    const sizes = useMemo(() => sizeOptions(items, department), [items, department]);
    const conditions = useMemo(() => conditionOptions(items, department), [items, department]);
    const { currentPage, totalPages, pageItems, goToPage } = usePagination(filtered);

    if (!isOpen) return <FashionComingSoon onNavigate={onNavigate} />;

    const categories = department ? FASHION_CATEGORIES[department] : [];
    const isFiltered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FASHION_FILTERS);
    const switchDepartment = (target) => {
        setFilters(DEFAULT_FASHION_FILTERS);
        onNavigate(target);
    };

    return (
        <motion.div {...pageMotionProps} className={pageShell}>
            {isPreview && (
                <div role="status" className="fixed bottom-0 inset-x-0 z-40 bg-[#D4AF37] text-[#111] text-[10px] font-bold uppercase tracking-[0.2em] text-center py-2 px-4">
                    Preview: customers still see “Coming soon”. Checkout opens when you launch the section in the admin panel.
                </div>
            )}
            <div className="max-w-screen-2xl mx-auto px-6 lg:px-12">
                <header className="border-b border-gray-200 dark:border-gray-800 pb-8 mb-8">
                    <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">{FASHION_NAME}</p>
                    <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-[#111] dark:text-white mb-3">
                        {department ? (department === 'Jewellery' ? 'Jewellery' : `${department}’s Fashion`) : 'Fashion & Accessories'}
                    </h1>
                    <p className="text-sm text-gray-500 max-w-2xl">{FASHION_TAGLINE}</p>
                </header>

                <nav aria-label="Departments" className="flex flex-wrap gap-2 mb-8">
                    {[{ name: 'All', page: 'fashion' }, ...FASHION_DEPARTMENTS].map((d) => {
                        const active = (d.name === 'All' && !department) || d.name === department;
                        return (
                            <button key={d.name} onClick={() => switchDepartment(d.page)} aria-current={active ? 'page' : undefined}
                                className={`px-5 h-10 text-[10px] font-bold uppercase tracking-[0.2em] border transition-colors ${active ? 'bg-[#111] text-white border-[#111] dark:bg-white dark:text-[#111] dark:border-white' : 'border-gray-300 dark:border-gray-700 text-[#111] dark:text-white hover:border-[#111] dark:hover:border-white'}`}>
                                {d.name}
                            </button>
                        );
                    })}
                </nav>

                <ul className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10 text-[10px] uppercase tracking-[0.2em] text-gray-500">
                    <li className="border-l-2 border-[#D4AF37] pl-3">One of a kind: only 1 of each</li>
                    <li className="border-l-2 border-[#D4AF37] pl-3">Condition graded honestly</li>
                    <li className="border-l-2 border-[#D4AF37] pl-3">Measured by hand</li>
                    <li className="border-l-2 border-[#D4AF37] pl-3">
                        <button onClick={() => onNavigate('size-guide')} className="uppercase tracking-[0.2em] underline underline-offset-4 hover:text-[#111] dark:hover:text-white">Size guide</button>
                    </li>
                </ul>

                {!loading && (
                    <div className="mb-12 border-y border-gray-200 dark:border-gray-800 py-5">
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                            {department ? (
                                <Select id="f-category" label="Category" value={filters.category} onChange={(category) => set({ category })}>
                                    <option value="All">All</option>
                                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                                </Select>
                            ) : (
                                <Select id="f-department" label="Department" value="" onChange={(target) => target && switchDepartment(target)}>
                                    <option value="">All</option>
                                    {FASHION_DEPARTMENTS.map((d) => <option key={d.name} value={d.page}>{d.name}</option>)}
                                </Select>
                            )}
                            <Select id="f-size" label="Size" value={filters.size} onChange={(size) => set({ size })}>
                                <option value="All">All sizes</option>
                                {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                            </Select>
                            <Select id="f-condition" label="Condition" value={filters.condition} onChange={(condition) => set({ condition })}>
                                <option value="All">Any condition</option>
                                {conditions.map((c) => <option key={c} value={c}>{c}</option>)}
                            </Select>
                            <Select id="f-price" label="Price" value={filters.price} onChange={(price) => set({ price })}>
                                {PRICE_BANDS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                            </Select>
                            <Select id="f-sort" label="Sort" value={filters.sort} onChange={(sort) => set({ sort })}>
                                {FASHION_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </Select>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-4 mt-5">
                            <label className="flex items-center gap-2 cursor-pointer select-none text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
                                <input type="checkbox" checked={filters.availableOnly} onChange={(e) => set({ availableOnly: e.target.checked })} className="rounded-none border-gray-400 text-[#111] focus:ring-[#111]" />
                                Hide sold pieces
                            </label>
                            <div className="flex items-center gap-6">
                                {isFiltered && (
                                    <button onClick={() => setFilters(DEFAULT_FASHION_FILTERS)} className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#111] dark:text-white border-b border-[#111] dark:border-white">Clear filters</button>
                                )}
                                <span className="text-[10px] uppercase tracking-[0.2em] text-gray-400" aria-live="polite">{filtered.length} piece{filtered.length === 1 ? '' : 's'}</span>
                            </div>
                        </div>
                    </div>
                )}

                {!loading && filtered.length === 0 ? (
                    <div className={`${card} p-16 text-center`}>
                        <p className="text-xs tracking-widest uppercase font-medium text-gray-500 mb-6">
                            {items.length === 0 ? 'New pieces are on their way. Check back soon.' : 'No pieces match these filters.'}
                        </p>
                        {isFiltered && <button onClick={() => setFilters(DEFAULT_FASHION_FILTERS)} className={linkUnderline}>Clear filters</button>}
                    </div>
                ) : (
                    <ProductGrid
                        products={pageItems}
                        loading={loading}
                        skeletonCount={8}
                        onProductClick={onProductClick}
                        onToggleWishlist={onToggleWishlist}
                        wishlist={currentUser?.wishlist}
                    />
                )}
                {!loading && <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={goToPage} />}

                <p className="text-center text-xs text-gray-500 mt-20">
                    Before you buy, read our <button onClick={() => onNavigate('fashion-policy')} className="underline underline-offset-4 hover:text-[#111] dark:hover:text-white">Fashion &amp; Accessories policy</button> on condition, fit and returns.
                </p>
            </div>
        </motion.div>
    );
};

export default FashionPage;
