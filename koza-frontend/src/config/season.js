// Festive season for the customer site: Christmas (1-30 Dec) then New Year (31 Dec-6 Jan).
// Everything seasonal renders nothing when getSeason() is null.
import { getItem, setItem } from '../utils/storage';

export const SEASONS = ['christmas', 'newyear'];

/** 'christmas' | 'newyear' | null for the given date (local time). */
export const getSeason = (now = new Date()) => {
    const month = now.getMonth(); // 0 = Jan
    const day = now.getDate();
    if (month === 11) return day <= 30 ? 'christmas' : 'newyear';
    if (month === 0 && day <= 6) return 'newyear';
    return null;
};

const COPY = {
    christmas: {
        label: 'Merry Christmas',
        strip: 'from all of us at Opevicky 🎄',
        emoji: '🎄',
        more: ' Give the gift of scent this season',
        footer: 'Season\'s greetings from the Opevicky family',
    },
    newyear: {
        label: 'Happy New Year',
        strip: 'from all of us at Opevicky ✨',
        emoji: '✨',
        more: ' Start the year with a signature scent',
        footer: 'Happy New Year from the Opevicky family',
    },
};

export const seasonCopy = (season) => COPY[season] || null;

// --- Testing override ---
// /?season=christmas|newyear|off lasts for this browser tab only, like the fashion preview link.
const OVERRIDE_KEY = 'seasonOverride';

export const startSeasonOverrideFromUrl = () => {
    try {
        const value = new URLSearchParams(window.location.search).get('season');
        if (value && [...SEASONS, 'off'].includes(value)) {
            sessionStorage.setItem(OVERRIDE_KEY, value);
            const params = new URLSearchParams(window.location.search);
            params.delete('season');
            const query = params.toString();
            window.history.replaceState({}, '', window.location.pathname + (query ? `?${query}` : '')); // tidy the address
        }
    } catch { /* storage unavailable */ }
};

/** The season to show: a tab override if one is set, otherwise the real calendar. */
export const resolveSeason = (now = new Date()) => {
    startSeasonOverrideFromUrl();
    let override = null;
    try { override = sessionStorage.getItem(OVERRIDE_KEY); } catch { /* storage unavailable */ }
    if (override === 'off') return null;
    if (SEASONS.includes(override)) return override;
    return getSeason(now);
};

// --- Banner dismissal ---
const BANNER_KEY = 'seasonBannerDismissed';
export const isSeasonBannerDismissed = (season) => getItem(BANNER_KEY) === season;
export const dismissSeasonBanner = (season) => setItem(BANNER_KEY, season);
