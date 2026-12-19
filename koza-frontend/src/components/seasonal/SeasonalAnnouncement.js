import React, { useEffect, useState } from 'react';
import { AnnouncementBar } from '../fashion/FashionAnnouncement';
import { dismissSeasonBanner, isSeasonBannerDismissed, seasonCopy } from '../../config/season';
import { isBannerDismissed, isFashionPage } from '../../config/fashion';
import { XIcon } from '../icons';

const ROTATE_MS = 7000;

const prefersReducedMotion = () => {
    try { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
};

/**
 * Top strip. Outside the festive season it is exactly the fashion AnnouncementBar. In season it
 * alternates the fashion message with a greeting, one at a time (fashion first).
 * `launched` is null while the fashion state is still loading.
 */
const SeasonalAnnouncement = ({ season, launched, onNavigate, currentPage }) => {
    const [showSeasonStrip, setShowSeasonStrip] = useState(false);
    const [fashionClosed, setFashionClosed] = useState(false); // re-render trigger after the bar's own close button
    const [seasonClosed, setSeasonClosed] = useState(false);
    const [reduceMotion] = useState(prefersReducedMotion);

    const copy = seasonCopy(season);
    const fashionReady = launched !== null;
    // AnnouncementBar renders null on fashion pages and once dismissed
    const fashionVisible = fashionReady && !isFashionPage(currentPage) && !isBannerDismissed(launched) && !fashionClosed;
    const seasonVisible = Boolean(copy) && !seasonClosed && !isSeasonBannerDismissed(season);
    const rotating = fashionVisible && seasonVisible && !reduceMotion;

    useEffect(() => {
        if (!rotating) { setShowSeasonStrip(false); return undefined; }
        const id = setInterval(() => setShowSeasonStrip((shown) => !shown), ROTATE_MS);
        return () => clearInterval(id);
    }, [rotating]);

    if (!season) {
        return fashionReady ? <AnnouncementBar launched={launched} onNavigate={onNavigate} currentPage={currentPage} /> : null;
    }

    // Reduced motion: no auto-rotation, so the fashion strip keeps the slot while it is available
    const showSeason = seasonVisible && (!fashionVisible || (rotating && showSeasonStrip));

    const closeSeason = () => {
        dismissSeasonBanner(season);
        setSeasonClosed(true);
    };

    return (
        <>
            {fashionReady && (
                // Kept mounted (just hidden) so its own state survives the rotation
                <div hidden={showSeason}>
                    <AnnouncementBar launched={launched} onNavigate={onNavigate} currentPage={currentPage} onDismiss={() => setFashionClosed(true)} />
                </div>
            )}
            {showSeason && (
                <div role="region" aria-label="Season's greetings" className="bg-[#111] text-white text-[10px] sm:text-[11px] tracking-[0.15em] uppercase">
                    <div className="max-w-screen-2xl mx-auto px-10 py-2 relative text-center">
                        <button onClick={() => onNavigate('shop')} className="hover:opacity-70 transition-opacity">
                            <span className="text-[#D4AF37] font-bold mr-2">{copy.label}</span>
                            {/* Phones: just the greeting and emoji, so the strip stays on one line */}
                            <span className="sm:hidden">{copy.emoji}</span>
                            <span className="hidden sm:inline">{copy.strip}</span>
                            {/* Full sentence only where it fits on one line */}
                            <span className="hidden lg:inline">{copy.more}</span>
                            <span aria-hidden="true" className="ml-2">→</span>
                        </button>
                        <button onClick={closeSeason} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100" aria-label={`Dismiss ${copy.label} message`}>
                            <XIcon className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

export default SeasonalAnnouncement;
