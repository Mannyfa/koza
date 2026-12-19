import React, { useState } from 'react';
import { getItem, setItem } from '../../utils/storage';
import Snowfall from './Snowfall';
import SnowToggle from './SnowToggle';

const SNOW_KEY = 'snowEnabled';
// Shopping and payment pages stay calm
const NO_SNOW_PAGES = ['cart', 'checkout', 'orderConfirmation'];

const prefersReducedMotion = () => {
    try { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
};

const initialEnabled = () => {
    const saved = getItem(SNOW_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
    return !prefersReducedMotion();
};

/** Snow plus its on/off button, remembering the visitor's choice. */
const SnowLayer = ({ season, page }) => {
    const [enabled, setEnabled] = useState(initialEnabled);
    if (!season || NO_SNOW_PAGES.includes(page)) return null;

    const toggle = () => {
        setItem(SNOW_KEY, String(!enabled));
        setEnabled(!enabled);
    };

    return (
        <>
            {enabled && <Snowfall />}
            <SnowToggle enabled={enabled} onToggle={toggle} />
        </>
    );
};

export default SnowLayer;
