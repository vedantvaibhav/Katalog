// Small effects the loop page uses: smooth scroll, the number tickers, and whether to hold still.
import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';

/** True when the page should show its still versions: reduced motion, or `?still` in the address
 * (for looking at the stills without changing a system setting, as the home's `?still` does). */
export function useStill() {
    const reduce = useReducedMotion();
    return reduce || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('still'));
}

export function useLenis() {
    const reduce = useStill();
    useEffect(() => {
        if (reduce) return;
        let lenis, raf, dead = false;
        import('lenis').then(({ default: Lenis }) => {
            if (dead) return;
            lenis = new Lenis({ duration: 0.9, smoothWheel: true, easing: (t) => 1 - Math.pow(1 - t, 4) });
            window.__lenis = lenis;
            const tick = (t) => { lenis.raf(t); raf = requestAnimationFrame(tick); };
            raf = requestAnimationFrame(tick);
        });
        return () => { dead = true; cancelAnimationFrame(raf); lenis?.destroy(); window.__lenis = null; };
    }, [reduce]);
}

// Counts up to a number when it comes into view, keeping its decimals. `value` like "5,000+", "114%", "5.2".
export function Ticker({ value, className = '' }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, amount: 0.6 });
    const reduce = useStill();
    const m = /^([^\d]*)([\d,.]+)(.*)$/.exec(value);
    const target = m ? parseFloat(m[2].replace(/,/g, '')) : 0;
    const dec = m && m[2].includes('.') ? m[2].split('.')[1].length : 0;
    const [n, setN] = useState(reduce ? target : 0);
    useEffect(() => {
        if (reduce) { setN(target); return; }
        if (!inView) return;
        const c = animate(0, target, { duration: 0.9, ease: [0.2, 0.7, 0.1, 1], onUpdate: setN });
        return () => c.stop();
    }, [inView, reduce, target]);
    if (!m) return <span className={className}>{value}</span>;
    const shown = n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return <span ref={ref} className={className} aria-label={value}><span aria-hidden="true">{m[1]}{shown}{m[3]}</span></span>;
}
