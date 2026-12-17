import React from 'react';
import { motion } from 'framer-motion';
import { pageMotionProps } from '../animations/variants';
import PageHeader from '../components/common/PageHeader';
import { FASHION_CONDITIONS, FASHION_NAME } from '../config/fashion';
import { linkUnderline, pageShell } from '../styles/classNames';

const HOW_WE_MEASURE = [
    ['Chest / Bust', 'Straight across, armpit to armpit, with the item laid flat.'],
    ['Waist', 'Straight across the waistband (or the narrowest point of a dress).'],
    ['Hips', 'Straight across the widest part, about 20 cm below the waist.'],
    ['Length', 'From the highest point of the shoulder (or the waistband) down to the hem.'],
    ['Shoulders', 'Straight across the back, from one shoulder seam to the other.'],
    ['Sleeve', 'From the shoulder seam to the end of the cuff.'],
];

const WOMEN = [['6', '2', '34'], ['8', '4', '36'], ['10', '6', '38'], ['12', '8', '40'], ['14', '10', '42'], ['16', '12', '44'], ['18', '14', '46']];
const MEN = [['S', '36–38'], ['M', '38–40'], ['L', '40–42'], ['XL', '42–44'], ['XXL', '44–46']];
const SHOES = [['3', '36'], ['4', '37'], ['5', '38'], ['6', '39'], ['7', '40–41'], ['8', '42'], ['9', '43'], ['10', '44'], ['11', '45'], ['12', '46']];

const Table = ({ caption, head, rows }) => (
    <table className="w-full text-sm mb-12">
        <caption className="text-left text-xs font-bold tracking-[0.2em] uppercase text-[#111] dark:text-white mb-4">{caption}</caption>
        <thead>
            <tr className="border-b border-[#111] dark:border-white">
                {head.map((h) => <th key={h} scope="col" className="py-2 text-left text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">{h}</th>)}
            </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
            {rows.map((row) => (
                <tr key={row[0]}>{row.map((cell, i) => <td key={i} className="py-2 text-[#111] dark:text-gray-200">{cell}</td>)}</tr>
            ))}
        </tbody>
    </table>
);

/** /size-guide: how Opevicky Fashion & Accessories pieces are measured and graded. */
const SizeGuidePage = ({ onNavigate }) => (
    <motion.div {...pageMotionProps} className={pageShell}>
        <article className="max-w-3xl mx-auto px-6">
            <PageHeader title="Size Guide" subtitle={FASHION_NAME} size="lg" />

            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-6">
                Thrifted pieces come from many brands and countries, so the size on the label is only a starting point.
                Every item we list is measured by hand, laid flat, in inches. The best way to check the fit is to measure
                something you own that fits you well, the same way, and compare.
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-12">
                A flat measurement is across the front only. For the full way round (for example your chest), double it.
            </p>

            <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-[#111] dark:text-white mb-6 border-b border-gray-200 dark:border-gray-800 pb-4">How we measure</h2>
            <dl className="mb-16 space-y-4">
                {HOW_WE_MEASURE.map(([term, text]) => (
                    <div key={term} className="grid grid-cols-3 gap-4 text-sm">
                        <dt className="font-semibold text-[#111] dark:text-white">{term}</dt>
                        <dd className="col-span-2 text-gray-600 dark:text-gray-300">{text}</dd>
                    </div>
                ))}
            </dl>

            <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-[#111] dark:text-white mb-6 border-b border-gray-200 dark:border-gray-800 pb-4">Size conversions</h2>
            <p className="text-xs text-gray-500 mb-8">A rough guide. Brands vary, so always check the measurements on the item.</p>
            <Table caption="Women’s clothing" head={['UK', 'US', 'EU']} rows={WOMEN} />
            <Table caption="Men’s tops (chest, full way round)" head={['Size', 'Chest (inches)']} rows={MEN} />
            <Table caption="Shoes" head={['UK', 'EU']} rows={SHOES} />

            <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-[#111] dark:text-white mb-6 border-b border-gray-200 dark:border-gray-800 pb-4">Condition grades</h2>
            <dl className="mb-16 space-y-4">
                {FASHION_CONDITIONS.map((c) => (
                    <div key={c.name} className="grid grid-cols-3 gap-4 text-sm">
                        <dt className="font-semibold text-[#111] dark:text-white">{c.name}</dt>
                        <dd className="col-span-2 text-gray-600 dark:text-gray-300">{c.meaning}</dd>
                    </div>
                ))}
            </dl>

            <footer className="border-t border-gray-200 dark:border-gray-800 pt-10 flex flex-col sm:flex-row gap-6 justify-center items-center">
                <button onClick={() => onNavigate('fashion')} className={linkUnderline}>Shop {FASHION_NAME}</button>
                <button onClick={() => onNavigate('fashion-policy')} className={linkUnderline}>Read the Fashion &amp; Accessories policy</button>
            </footer>
        </article>
    </motion.div>
);

export default SizeGuidePage;
