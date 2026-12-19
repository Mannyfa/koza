import React from 'react';

/** Small round button, bottom-left (the bottom-right corner is kept free for prompts/widgets). */
const SnowToggle = ({ enabled, onToggle }) => (
    <button
        type="button"
        onClick={onToggle}
        aria-label={enabled ? 'Turn snow off' : 'Turn snow on'}
        aria-pressed={enabled}
        className={`fixed bottom-5 left-5 z-40 h-10 w-10 rounded-full flex items-center justify-center text-lg shadow-lg border transition-colors ${
            enabled
                ? 'bg-[#111] text-white border-[#D4AF37] dark:bg-white dark:text-[#111]'
                : 'bg-white text-gray-400 border-gray-300 dark:bg-[#1A1A1A] dark:text-gray-500 dark:border-gray-700'
        }`}
    >
        <span aria-hidden="true">❄</span>
    </button>
);

export default SnowToggle;
