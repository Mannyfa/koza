import React from 'react';
import { motion } from 'framer-motion';
import { pageMotionProps } from '../animations/variants';
import policies from '../data/policies.json';
import { linkUnderline, pageShell } from '../styles/classNames';

const POLICY_BY_PAGE = {
    [policies.business.page]: policies.business,
    [policies.delivery.page]: policies.delivery,
    [policies.fashion.page]: policies.fashion,
};

const Block = ({ block }) => {
    if (Array.isArray(block)) {
        return (
            <ul className="mb-6 space-y-3">
                {block.map((item) => (
                    <li key={item} className="flex items-start text-sm leading-relaxed">
                        <span className="mr-3 text-[#D4AF37]" aria-hidden="true">•</span>
                        <span>{item}</span>
                    </li>
                ))}
            </ul>
        );
    }
    if (block && typeof block === 'object') {
        return (
            <p className="mb-6 text-sm leading-relaxed">
                <strong className="font-semibold text-[#111] dark:text-white">{block.label}</strong><br />
                {block.text}
            </p>
        );
    }
    return <p className="mb-6 text-sm leading-relaxed">{block}</p>;
};

/** Business Policy (/policies), Delivery Information (/delivery) and the Fashion & Accessories policy (/fashion-policy), from data/policies.json. */
const PolicyPage = ({ page, onNavigate }) => {
    const policy = POLICY_BY_PAGE[page] || policies.business;
    const other = policy === policies.business ? policies.delivery : policies.business;
    const isFashionPolicy = policy === policies.fashion;

    // Contents links scroll within the page instead of changing the address
    const jumpTo = (e, id) => {
        e.preventDefault();
        const target = document.getElementById(id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <motion.div {...pageMotionProps} className={pageShell}>
            <article className="max-w-3xl mx-auto px-6">
                <header className="text-center border-b border-gray-200 dark:border-gray-800 pb-12 mb-12">
                    <p className="text-xs font-bold tracking-[0.3em] uppercase text-gray-400 mb-6">{isFashionPolicy ? 'Opevicky Fashion & Accessories' : 'Opevicky Scents'}</p>
                    <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-[#111] dark:text-white mb-6">{policy.title}</h1>
                    {policy.intro.map((text) => (
                        <p key={text} className="text-sm md:text-base text-gray-500 leading-relaxed max-w-2xl mx-auto">{text}</p>
                    ))}
                </header>

                <nav aria-label="Contents" className="mb-16 border border-gray-200 dark:border-gray-800 p-6 sm:p-8 bg-white dark:bg-[#111]">
                    <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-gray-400 mb-4">Contents</p>
                    <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
                        {policy.sections.map((section, i) => (
                            <li key={section.id}>
                                <a href={`#${section.id}`} onClick={(e) => jumpTo(e, section.id)} className="text-gray-600 dark:text-gray-300 hover:text-[#111] dark:hover:text-white transition-colors">
                                    <span className="text-[#D4AF37] mr-2">{i + 1}.</span>{section.heading}
                                </a>
                            </li>
                        ))}
                    </ol>
                </nav>

                <div className="text-gray-600 dark:text-gray-300">
                    {policy.sections.map((section, i) => (
                        <section key={section.id} id={section.id} className="scroll-mt-32 mb-12">
                            <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-[#111] dark:text-white mb-6 border-b border-gray-200 dark:border-gray-800 pb-4">
                                <span className="text-[#D4AF37] mr-2">{i + 1}.</span>{section.heading}
                            </h2>
                            {section.blocks.map((block, j) => <Block key={j} block={block} />)}
                        </section>
                    ))}
                    <p className="text-sm font-medium text-[#111] dark:text-white mt-16 mb-16 text-center italic">{policy.closing}</p>
                </div>

                <footer className="border-t border-gray-200 dark:border-gray-800 pt-10 flex flex-col sm:flex-row gap-6 justify-center items-center text-center">
                    <button onClick={() => onNavigate('contact')} className={linkUnderline}>Questions? Contact Us</button>
                    {isFashionPolicy && <button onClick={() => onNavigate('size-guide')} className={linkUnderline}>Size Guide</button>}
                    <button onClick={() => onNavigate(other.page)} className={linkUnderline}>Read our {other.navLabel}</button>
                </footer>
            </article>
        </motion.div>
    );
};

export default PolicyPage;
