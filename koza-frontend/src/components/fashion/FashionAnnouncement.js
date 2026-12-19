import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { EASE } from '../../animations/variants';
import { dismissBanner, FASHION_NAME, isBannerDismissed } from '../../config/fashion';
import { XIcon } from '../icons';

/**
 * Slim strip across the top of every page announcing Opevicky Fashion & Accessories.
 * "Coming soon" until launch, then "Now open". Closing it hides it on this device until the
 * section's state changes (so the launch is announced again).
 */
export const AnnouncementBar = ({ launched, onNavigate, currentPage, onDismiss }) => {
    const [hidden, setHidden] = useState(() => isBannerDismissed(launched));
    if (hidden || currentPage === 'fashion' || String(currentPage).startsWith('fashion/')) return null;

    const close = () => {
        dismissBanner(launched);
        if (onDismiss) onDismiss();
        setHidden(true);
    };

    return (
        <div role="region" aria-label="Announcement" className="bg-[#111] text-white text-[10px] sm:text-[11px] tracking-[0.15em] uppercase">
            <div className="max-w-screen-2xl mx-auto px-10 py-2 relative text-center">
                <button onClick={() => onNavigate('fashion')} className="hover:opacity-70 transition-opacity">
                    <span className="text-[#D4AF37] font-bold mr-2">{launched ? 'Now open' : 'Coming soon'}</span>
                    {FASHION_NAME}
                    <span className="hidden sm:inline">: thrifted fashion &amp; jewellery</span>
                    <span aria-hidden="true" className="ml-2">→</span>
                </button>
                <button onClick={close} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100" aria-label="Dismiss announcement">
                    <XIcon className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
};

/** Large announcement on the home page, right under the hero. */
export const FashionHomeBanner = ({ launched, onNavigate }) => (
    <section aria-labelledby="fashion-banner-heading" className="bg-[#0A0A0A] text-white border-y border-gray-900 overflow-hidden">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.9, ease: EASE }}
            className="max-w-screen-2xl mx-auto px-6 lg:px-12 py-20 md:py-28 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8">
                <p className="inline-block border border-[#D4AF37] text-[#D4AF37] text-[10px] font-bold uppercase tracking-[0.4em] px-4 py-2 mb-8">
                    {launched ? 'Now open' : 'Coming soon'}
                </p>
                <h2 id="fashion-banner-heading" className="text-4xl md:text-6xl font-black uppercase tracking-tight leading-[0.95] mb-6">
                    {FASHION_NAME}
                </h2>
                <p className="text-sm md:text-base text-gray-400 max-w-xl leading-relaxed">
                    Opevicky is growing. Hand-picked thrifted fashion for women and men, plus jewellery: one-of-a-kind pieces,
                    honestly graded and measured, with the same secure checkout you already trust.
                </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
                <button onClick={() => onNavigate('fashion')} className="bg-white text-[#111] px-10 py-5 text-xs font-bold tracking-[0.2em] uppercase hover:bg-[#D4AF37] transition-colors">
                    {launched ? 'Shop the collection' : 'Take a first look'}
                </button>
            </div>
        </motion.div>
    </section>
);
