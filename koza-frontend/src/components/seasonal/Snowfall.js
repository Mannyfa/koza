import React, { useEffect, useRef } from 'react';

const BURST_MS = 10000; // heavier snow while the page has just opened
const COUNTS = { desktop: { burst: 120, calm: 40 }, mobile: { burst: 60, calm: 20 } };

const makeFlake = (w, h, startAbove) => ({
    x: Math.random() * w,
    y: startAbove ? -10 - Math.random() * h * 0.3 : Math.random() * h,
    r: 1.5 + Math.random() * 2.5,
    speed: 0.6 + Math.random() * 1.2,
    drift: (Math.random() - 0.5) * 0.6,
    phase: Math.random() * Math.PI * 2,
    sway: 0.3 + Math.random() * 0.8,
    alpha: 0.5 + Math.random() * 0.4,
});

/** Full-screen falling snow on a single click-through canvas. */
const Snowfall = () => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        // jsdom has no canvas; skip quietly
        let ctx = null;
        try { ctx = canvas && canvas.getContext && canvas.getContext('2d'); } catch { ctx = null; }
        if (!ctx) return undefined;

        let w = 0;
        let h = 0;
        let flakes = [];
        let frame = null;
        const startedAt = performance.now();

        const targetCount = (now) => {
            const set = window.innerWidth < 768 ? COUNTS.mobile : COUNTS.desktop;
            const t = (now - startedAt) / BURST_MS;
            if (t <= 1) return set.burst;
            // ease down to light snow over the next few seconds
            const ease = Math.min(1, (t - 1) * (BURST_MS / 5000));
            return Math.round(set.burst - (set.burst - set.calm) * ease);
        };

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            canvas.style.width = `${w}px`;
            canvas.style.height = `${h}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        const draw = (now) => {
            ctx.clearRect(0, 0, w, h);
            const target = targetCount(now);
            // Grow towards the target; surplus flakes are retired when they leave the screen
            while (flakes.length < target) flakes.push(makeFlake(w, h, true));

            // A thin slate outline keeps flakes visible on light pages (cheaper than shadowBlur on phones)
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
            ctx.lineWidth = 0.6;
            for (let i = flakes.length - 1; i >= 0; i -= 1) {
                const f = flakes[i];
                f.y += f.speed;
                f.phase += 0.015;
                f.x += f.drift + Math.sin(f.phase) * f.sway;
                if (f.y > h + 10 || f.x < -20 || f.x > w + 20) {
                    // retire surplus flakes, otherwise recycle this one at the top
                    if (flakes.length > target) flakes.splice(i, 1);
                    else flakes[i] = makeFlake(w, h, true);
                    continue;
                }
                ctx.globalAlpha = f.alpha;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
            frame = requestAnimationFrame(draw);
        };

        const stop = () => {
            if (frame !== null) cancelAnimationFrame(frame);
            frame = null;
        };
        const start = () => {
            if (frame === null) frame = requestAnimationFrame(draw);
        };
        const onVisibility = () => (document.hidden ? stop() : start());

        resize();
        flakes = Array.from({ length: Math.floor(targetCount(startedAt) / 2) }, () => makeFlake(w, h, false));
        window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', onVisibility);
        if (!document.hidden) start();

        return () => {
            stop();
            window.removeEventListener('resize', resize);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);

    return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 z-40 pointer-events-none" />;
};

export default Snowfall;
