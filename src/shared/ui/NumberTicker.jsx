// NumberTicker: counts up to a number when it is scrolled to, then holds it. Tabular figures so
// the width does not jitter. Reduced motion shows the number at once.
import { animate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

export function NumberTicker({ value, from = 0, decimals = 0, prefix = '', suffix = '', duration = 1.8, className = '', locale = 'en-US' }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, amount: 0.6 });
    const reduced = useReducedMotion();
    const [n, setN] = useState(reduced ? value : from);
    useEffect(() => {
        if (reduced) { setN(value); return; }
        if (!inView) return;
        const c = animate(from, value, { duration, ease: [0.19, 1, 0.22, 1], onUpdate: setN });
        return () => c.stop();
    }, [inView, value, from, duration, reduced]);
    const fmt = (x) => x.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return (
        <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums' }} aria-label={`${prefix}${fmt(value)}${suffix}`}>
            <span aria-hidden="true">{prefix}{fmt(n)}{suffix}</span>
        </span>
    );
}
export default NumberTicker;
