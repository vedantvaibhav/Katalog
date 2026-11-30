// ScrambleText: letters cycle through glyphs and settle left to right, on hover and/or when
// scrolled into view. Screen readers get the real text; reduced motion shows it still.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

const GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789@#%&*+=/K';

export function ScrambleText({ text, as: Tag = 'span', className = '', trigger = 'both', duration = 900, glyphs = GLYPHS, once = false }) {
    const ref = useRef(null);
    const raf = useRef(0);
    const [out, setOut] = useState(text);
    const reduced = useReducedMotion();
    const inView = useInView(ref, { once: true, amount: 0.4 });
    const played = useRef(false);

    const play = useCallback(() => {
        if (reduced) return;
        if (once && played.current) return;
        played.current = true;
        cancelAnimationFrame(raf.current);
        const start = performance.now();
        const chars = [...text];
        const tick = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const settled = Math.floor(t * chars.length * 1.15 - chars.length * 0.15);
            setOut(chars.map((c, i) => (c === ' ' || c === '.' || i < settled ? c : glyphs[(Math.random() * glyphs.length) | 0])).join(''));
            if (t < 1) raf.current = requestAnimationFrame(tick);
            else setOut(text);
        };
        raf.current = requestAnimationFrame(tick);
    }, [text, duration, glyphs, reduced, once]);

    useEffect(() => { setOut(text); }, [text]);
    useEffect(() => { if (inView && (trigger === 'view' || trigger === 'both')) play(); }, [inView, trigger, play]);
    useEffect(() => () => cancelAnimationFrame(raf.current), []);

    const hover = trigger === 'hover' || trigger === 'both' ? { onPointerEnter: play, onFocus: play } : {};
    return (
        <Tag ref={ref} className={className} aria-label={text} {...hover}>
            <span aria-hidden="true">{out}</span>
        </Tag>
    );
}
export default ScrambleText;
