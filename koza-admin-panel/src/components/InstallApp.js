import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Modal from './Modal';

// "Install app" option in the sidebar: puts the admin panel on a phone's home screen
// (or a computer's taskbar). Chrome/Edge/Android get the browser's one-tap install;
// iPhone and other browsers get step-by-step cards. Hidden once running as an installed app.

const isStandalone = () =>
    (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true;

const detectPlatform = () => {
    const ua = window.navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && window.navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android|Mobile/i.test(ua)) return 'mobile';
    return 'desktop';
};

const iconClass = 'w-8 h-8 text-amber-500';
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
const MonitorIcon = () => (
    <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" />
    </svg>
);
const DownloadIcon = () => (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v12m0 0l-4-4m4 4l4-4M5 20h14" />
    </svg>
);

const STEPS = {
    ios: [
        { Icon: ShareIcon, title: 'Tap Share', text: 'The square with an arrow, at the bottom (or top) of Safari.' },
        { Icon: AddSquareIcon, title: 'Tap “Add to Home Screen”', text: 'Scroll down the list if you don’t see it.' },
        { Icon: CheckIcon, title: 'Tap “Add”', text: 'OPV Admin is now on your home screen.' },
    ],
    mobile: [
        { Icon: MenuDotsIcon, title: 'Open the menu', text: 'Tap ⋮ or ☰ in your browser.' },
        { Icon: AddSquareIcon, title: 'Tap “Add to Home screen”', text: 'It may be called “Install app”.' },
        { Icon: CheckIcon, title: 'Tap “Add”', text: 'OPV Admin is now on your home screen.' },
    ],
    desktop: [
        { Icon: MenuDotsIcon, title: 'Open the browser menu', text: 'The ⋮ or … button at the top right of Chrome or Edge.' },
        { Icon: MonitorIcon, title: 'Choose “Install”', text: 'Under “Cast, save and share” or “Apps”.' },
        { Icon: CheckIcon, title: 'Click “Install”', text: 'OPV Admin opens in its own window.' },
    ],
};

const InstallApp = ({ onDone }) => {
    const [installEvent, setInstallEvent] = useState(null);
    const [showSteps, setShowSteps] = useState(false);
    const [installed, setInstalled] = useState(isStandalone);
    const [platform] = useState(detectPlatform);

    useEffect(() => {
        const onPrompt = (e) => { e.preventDefault(); setInstallEvent(e); };
        const onInstalled = () => { setInstalled(true); setShowSteps(false); };
        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('appinstalled', onInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, []);

    if (installed) return null;

    const handleClick = async () => {
        if (onDone) onDone();
        if (!installEvent) { setShowSteps(true); return; }
        installEvent.prompt();
        const { outcome } = await installEvent.userChoice.catch(() => ({ outcome: 'dismissed' }));
        setInstallEvent(null);
        if (outcome === 'accepted') setInstalled(true);
    };

    return (
        <>
            <button onClick={handleClick} className="w-full flex items-center space-x-3 p-3 rounded-lg transition text-slate-300 hover:bg-slate-800 hover:text-white">
                <DownloadIcon /><span>Install app</span>
            </button>

            {/* Rendered on <body>: the sliding sidebar would otherwise trap the pop-up inside it */}
            {createPortal(
            <Modal isOpen={showSteps} onClose={() => setShowSteps(false)}>
                <div className="text-left" role="dialog" aria-labelledby="install-admin-title">
                    <div className="flex items-center gap-3 mb-5 pr-8">
                        <img src="/logo192.png" alt="" width="48" height="48" className="w-12 h-12 rounded-xl flex-shrink-0" />
                        <div>
                            <h2 id="install-admin-title" className="text-lg font-bold text-slate-800">Install OPV Admin</h2>
                            <p className="text-sm text-slate-500">Open the admin panel in one tap from your {platform === 'desktop' ? 'computer' : 'home screen'}.</p>
                        </div>
                    </div>
                    <ol className="grid grid-cols-3 gap-2 mb-5">
                        {STEPS[platform].map(({ Icon, title, text }, i) => (
                            <li key={title} className="border rounded-lg p-3 flex flex-col items-center text-center">
                                <div className="mb-2"><Icon /></div>
                                <p className="text-xs font-bold text-slate-800 leading-snug mb-1">{i + 1}. {title}</p>
                                <p className="text-[11px] text-slate-500 leading-snug">{text}</p>
                            </li>
                        ))}
                    </ol>
                    <button onClick={() => setShowSteps(false)} className="w-full bg-slate-900 text-white py-2.5 rounded-md font-medium hover:bg-slate-800">Got it</button>
                </div>
            </Modal>,
            document.body)}
        </>
    );
};

export default InstallApp;
