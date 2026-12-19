import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HERO_SLIDE_INTERVAL_MS } from '../../config/constants';
import { heroSlides } from '../../data/siteData';
import { btnOutlineLight } from '../../styles/classNames';

const FESTIVE_COPY = {
    christmas: { title: 'The Gift of Scent', subtitle: 'Christmas gifts they\'ll remember', cta: 'Shop Christmas Gifts' },
    newyear: { title: 'New Year, New Scent', subtitle: 'Start the year smelling unforgettable', cta: 'Shop the Collection' },
};

// [top %, left %, delay s]: a few small stars twinkling over the festive slide
const SPARKLES = [[18, 12, 0], [30, 82, 0.8], [62, 20, 1.4], [70, 76, 0.4], [40, 50, 2], [22, 62, 1.1]];

const FestiveSparkles = () => (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {SPARKLES.map(([top, left, delay]) => (
            <span key={`${top}-${left}`} className="absolute text-[#D4AF37] text-lg animate-sparkle motion-reduce:animate-none motion-reduce:opacity-60" style={{ top: `${top}%`, left: `${left}%`, animationDelay: `${delay}s` }}>✦</span>
        ))}
    </div>
);

const HeroCarousel = ({ onNavigate, season = null }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    // In season, an extra festive slide goes first (reusing the first photo)
    const slides = useMemo(() => {
        const festive = FESTIVE_COPY[season];
        return festive ? [{ ...heroSlides[0], title: festive.title, subtitle: festive.subtitle, cta: festive.cta, festive: true }, ...heroSlides] : heroSlides;
    }, [season]);
    const slide = slides[currentIndex % slides.length];

    useEffect(() => {
        const interval = setInterval(() => setCurrentIndex((prev) => (prev + 1) % slides.length), HERO_SLIDE_INTERVAL_MS);
        return () => clearInterval(interval);
    }, [slides.length]);

    return (
        <div className="relative w-full h-screen overflow-hidden bg-[#111]">
            <AnimatePresence mode="wait">
                <motion.div key={currentIndex} initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.8, ease: 'easeInOut' }} className="absolute inset-0">
                    <img className="w-full h-full object-cover opacity-60" src={slide.imageUrl} alt="Luxury Perfume" />
                    {slide.festive && (
                        <>
                            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#7f1d1d]/50 via-transparent to-[#D4AF37]/20" />
                            <FestiveSparkles />
                        </>
                    )}
                </motion.div>
            </AnimatePresence>

            <div className="absolute inset-0 flex flex-col justify-center items-center text-center px-6 z-10">
                <motion.h1 key={`title-${currentIndex}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.2 }} className="text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-[0.1em] text-white mb-6">
                    {slide.title}
                </motion.h1>
                <motion.p key={`sub-${currentIndex}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.5 }} className="text-sm md:text-base tracking-[0.2em] uppercase text-gray-300 mb-10 max-w-lg font-light">
                    {slide.subtitle}
                </motion.p>
                <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.8 }} onClick={() => onNavigate('shop')} className={btnOutlineLight}>
                    {slide.cta || 'Discover Collection'}
                </motion.button>
            </div>
        </div>
    );
};

export default HeroCarousel;
