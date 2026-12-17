import React from 'react';
import { motion } from 'framer-motion';
import { EASE, pageMotionProps } from '../../animations/variants';
import { WHATSAPP_NUMBER } from '../../config/constants';
import { FASHION_DEPARTMENTS, FASHION_NAME, FASHION_TAGLINE } from '../../config/fashion';
import { btnOutlineLight, linkUnderline } from '../../styles/classNames';

const PROMISES = [
    { title: 'One of a kind', text: 'Every piece is a single item. When it’s gone, it’s gone.' },
    { title: 'Honest condition', text: 'Each item is graded, and any flaw is described and photographed.' },
    { title: 'Real measurements', text: 'Measured by hand, so you know how it fits before you buy.' },
    { title: 'Same trusted checkout', text: 'Secure Paystack payment and delivery across Nigeria.' },
];

const NOTIFY_TEXT = encodeURIComponent(`Hi Opevicky, please let me know when ${FASHION_NAME} opens.`);

/** Shown at /fashion (and every fashion page) until the section is launched from the admin panel. */
const FashionComingSoon = ({ onNavigate }) => (
    <motion.div {...pageMotionProps} className="bg-[#0A0A0A] text-white min-h-screen pt-32">
        <section className="relative overflow-hidden px-6 lg:px-12 pt-16 pb-24 text-center">
            {/* Oversized outline lettering behind the heading */}
            <p aria-hidden="true" className="pointer-events-none select-none absolute inset-x-0 top-6 text-[22vw] leading-none font-black uppercase tracking-tighter text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.08)]">
                Soon
            </p>
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: EASE }} className="relative">
                <p className="inline-block border border-[#D4AF37] text-[#D4AF37] text-[10px] font-bold uppercase tracking-[0.4em] px-4 py-2 mb-10">New from Opevicky</p>
                <h1 className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-black uppercase tracking-tight leading-[0.9] mb-8">
                    Coming<br />Soon
                </h1>
                <h2 className="text-lg sm:text-2xl md:text-3xl font-medium tracking-tight mb-6">{FASHION_NAME}</h2>
                <p className="text-sm md:text-base text-gray-400 max-w-xl mx-auto leading-relaxed mb-12">{FASHION_TAGLINE}</p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                    <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${NOTIFY_TEXT}`} target="_blank" rel="noopener noreferrer"
                        className="bg-[#D4AF37] text-[#111] px-10 py-4 text-xs font-bold tracking-[0.2em] uppercase hover:bg-white transition-colors">
                        Tell me when it opens
                    </a>
                    <button onClick={() => onNavigate('shop')} className={btnOutlineLight}>Shop fragrances</button>
                </div>
            </motion.div>
        </section>

        <section aria-label="What’s coming" className="border-t border-gray-900 px-6 lg:px-12 py-20">
            <div className="max-w-screen-xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-px bg-gray-900 border border-gray-900">
                {FASHION_DEPARTMENTS.map((d, i) => (
                    <motion.div key={d.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: i * 0.1, ease: EASE }}
                        className="bg-[#0A0A0A] p-10 md:p-12 min-h-[220px] flex flex-col justify-between">
                        <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">0{i + 1}</p>
                        <div>
                            <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tight mb-3">{d.name}</h3>
                            <p className="text-sm text-gray-400 leading-relaxed">{d.blurb}</p>
                        </div>
                    </motion.div>
                ))}
            </div>
        </section>

        <section className="bg-[#FAFAFA] dark:bg-[#111] text-[#111] dark:text-white px-6 lg:px-12 py-20">
            <div className="max-w-screen-xl mx-auto">
                <h2 className="text-xs font-bold tracking-[0.3em] uppercase text-gray-400 mb-12 text-center">What to expect</h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
                    {PROMISES.map((p) => (
                        <li key={p.title} className="border-t border-[#111] dark:border-white pt-6">
                            <h3 className="text-sm font-bold uppercase tracking-widest mb-3">{p.title}</h3>
                            <p className="text-sm text-gray-500 leading-relaxed">{p.text}</p>
                        </li>
                    ))}
                </ul>
                <p className="text-center mt-16">
                    <button onClick={() => onNavigate('size-guide')} className={linkUnderline}>See how we’ll measure each piece</button>
                </p>
            </div>
        </section>
    </motion.div>
);

export default FashionComingSoon;
