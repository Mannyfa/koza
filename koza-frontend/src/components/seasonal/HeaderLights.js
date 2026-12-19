import React from 'react';

const COLOURS = ['#dc2626', '#D4AF37', '#16a34a', '#ffffff'];
const BULBS = 40;

/** Decorative string of twinkling bulbs along the header's bottom edge (never affects layout or clicks). */
const HeaderLights = () => (
    <div aria-hidden="true" className="absolute inset-x-0 -bottom-1 h-2 flex justify-between overflow-hidden pointer-events-none">
        {Array.from({ length: BULBS }, (_, i) => {
            const colour = COLOURS[i % COLOURS.length];
            return (
                <span
                    key={i}
                    className="block h-1.5 w-1.5 rounded-full animate-twinkle motion-reduce:animate-none"
                    style={{ backgroundColor: colour, boxShadow: `0 0 6px ${colour}`, animationDelay: `${(i % 7) * 0.35}s` }}
                />
            );
        })}
    </div>
);

export default HeaderLights;
