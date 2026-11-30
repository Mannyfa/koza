import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { btnPrimary, linkUnderline } from '../../styles/classNames';
import { getItem, removeItem, setItem } from '../../utils/storage';

// "Add to Home Screen" pop-up.
// - Android / Chrome / Edge: the browser's own install prompt, behind one Install button.
// - iPhone / iPad: Apple offers no install button, so step cards show Share → Add to Home Screen → Add.
// - Other phone browsers: step cards for the browser menu.
// Shown after 20 seconds of browsing (never on checkout), at most once every 14 days if dismissed,
// and never once the site is running from the home screen.

export const SHOW_AFTER_MS = 20000;
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;
const DISMISSED_KEY = 'installPromptDismissedAt';
const OPEN_EVENT = 'opevicky:open-install';
const QUIET_PAGES = ['cart', 'checkout', 'orderConfirmation', 'auth'];

/** Opens the pop-up on demand (e.g. from the footer), ignoring the 14-day snooze. */
export const openInstallPrompt = () => window.dispatchEvent(new Event(OPEN_EVENT));

const isStandalone = () =>
    (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true;

const detectPlatform = () => {
    const ua = window.navigator.userAgent || '';
    const iPadAsMac = /Macintosh/.test(ua) && window.navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/i.test(ua) || iPadAsMac) return 'ios';
    if (/Android|Mobile/i.test(ua)) return 'mobile';
    return 'desktop';
};

const recentlyDismissed = () => {
    const at = Number(getItem(DISMISSED_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < SNOOZE_MS;
};

// --- Step card icons (drawn to look like the buttons customers will tap) ---
const iconClass = 'w-8 h-8 text-[#D4AF37]';
const ShareIcon = () => (
    <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12" /><path d="M8 7l4-4 4 4" /><path d="M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1" />
    </svg>
);
const AddSquareIcon = () => (
    <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8v8M8 12h8" />
    </svg>
);
const CheckIcon = () => (
    <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.5 2.5L16 9.5" />
    </svg>
);
const MenuDotsIcon = () => (
    <svg className={iconClass} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" />
    </svg>
);

const STEPS = {
    ios: [
        { Icon: ShareIcon, title: 'Tap Share', text: 'The square with an arrow, at the bottom (or top) of your browser.' },
        { Icon: AddSquareIcon, title: 'Tap “Add to Home Screen”', text: 'Scroll down the list if you don’t see it.' },
        { Icon: CheckIcon, title: 'Tap “Add”', text: 'Top-right corner. Opevicky is now on your home screen.' },
    ],
    mobile: [
        { Icon: MenuDotsIcon, title: 'Open the menu', text: 'Tap ⋮ or ☰ in your browser, usually at the top or bottom.' },
        { Icon: AddSquareIcon, title: 'Tap “Add to Home screen”', text: 'It may be called “Install app”.' },
        { Icon: CheckIcon, title: 'Tap “Add”', text: 'Opevicky is now on your home screen.' },
    ],
};

const StepCards = ({ steps }) => (
    <ol className="grid grid-cols-3 gap-2 sm:gap-3 mb-8">
        {steps.map(({ Icon, title, text }, i) => (
            <li key={title} className="border border-gray-200 dark:border-gray-800 p-3 sm:p-4 flex flex-col items-center text-center">
                <div className="mb-3"><Icon /></div>
                <p className="text-[11px] sm:text-xs font-bold text-[#111] dark:text-white leading-snug mb-1">{i + 1}. {title}</p>
                <p className="text-[10px] sm:text-[11px] text-gray-500 leading-snug">{text}</p>
            </li>
        ))}
    </ol>
);

const InstallPrompt = ({ currentPage }) => {
    const [open, setOpen] = useState(false);
    const [ready, setReady] = useState(false); // 20 seconds of browsing have passed
    const [installEvent, setInstallEvent] = useState(null); // Chrome/Edge's deferred install prompt
    const [platform] = useState(detectPlatform);
    const shownRef = useRef(false);

    // Capture the browser's install prompt so it can sit behind our button
    useEffect(() => {
        const onPrompt = (e) => { e.preventDefault(); setInstallEvent(e); };
        const onInstalled = () => { setOpen(false); setInstallEvent(null); removeItem(DISMISSED_KEY); };
        const onOpen = () => setOpen(true);
        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('appinstalled', onInstalled);
        window.addEventListener(OPEN_EVENT, onOpen);
        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('appinstalled', onInstalled);
            window.removeEventListener(OPEN_EVENT, onOpen);
        };
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => setReady(true), SHOW_AFTER_MS);
        return () => clearTimeout(timer);
    }, []);

    // Show automatically once per visit, when it makes sense
    useEffect(() => {
        if (!ready || shownRef.current || isStandalone() || recentlyDismissed()) return;
        if (QUIET_PAGES.includes(currentPage)) return; // wait until they've finished paying
        if (platform === 'desktop' && !installEvent) return; // desktop: only where the browser can install
        shownRef.current = true;
        setOpen(true);
    }, [ready, currentPage, platform, installEvent]);

    const dismiss = useCallback(() => {
        setItem(DISMISSED_KEY, String(Date.now()));
        setOpen(false);
    }, []);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') dismiss(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, dismiss]);

    const install = async () => {
        if (!installEvent) return;
        installEvent.prompt();
        const { outcome } = await installEvent.userChoice.catch(() => ({ outcome: 'dismissed' }));
        setInstallEvent(null);
        if (outcome === 'accepted') setOpen(false);
        else dismiss();
    };

    const alreadyInstalled = isStandalone();

    return (
        <AnimatePresence>
            {open && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={dismiss}
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#111]/70 backdrop-blur-sm"
                    role="dialog" aria-modal="true" aria-labelledby="install-title">
                    <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
                        onClick={(e) => e.stopPropagation()}
                        className="relative bg-white dark:bg-[#0A0A0A] w-full sm:max-w-lg border border-gray-200 dark:border-gray-800 p-6 pb-8 sm:p-10 rounded-none max-h-[90vh] overflow-y-auto">
                        <button onClick={dismiss} aria-label="Close" className="absolute top-3 right-3 text-gray-400 hover:text-[#111] dark:hover:text-white text-2xl leading-none p-2">×</button>

                        <div className="flex items-center gap-4 mb-6 pr-8">
                            <img src="/logo192.png" alt="" width="56" height="56" className="w-14 h-14 border border-gray-200 dark:border-gray-800 flex-shrink-0" />
                            <div>
                                <h2 id="install-title" className="text-sm sm:text-base font-black uppercase tracking-[0.15em] text-[#111] dark:text-white leading-snug">
                                    Add Opevicky to your home screen
                                </h2>
                                <p className="text-xs text-gray-500 mt-1">Open the shop in one tap, like an app. Free, and no app store needed.</p>
                            </div>
                        </div>

                        {alreadyInstalled ? (
                            <p className="text-sm text-gray-500 mb-8">You’re already using the Opevicky app from your home screen.</p>
                        ) : installEvent ? (
                            <button onClick={install} className={`w-full py-4 mb-6 ${btnPrimary}`}>Install</button>
                        ) : platform === 'desktop' ? (
                            <p className="text-sm text-gray-500 mb-8">
                                Open <strong>opevickyscents.com.ng</strong> on your phone to add Opevicky to your home screen.
                            </p>
                        ) : (
                            <StepCards steps={STEPS[platform]} />
                        )}

                        <div className="text-center">
                            <button onClick={dismiss} className={linkUnderline}>Maybe later</button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default InstallPrompt;
