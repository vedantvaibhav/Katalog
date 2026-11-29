// StoryProgress: the segmented bars over a story, as in a year-in-review. The current bar fills,
// then the next begins. Hold (pointer down) or hover to pause. Controlled with `index`/`onChange`
// or left to run on its own.
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export function StoryProgress({ count = 5, duration = 4, index: controlled, onChange, paused = false, loop = true, className = '' }) {
    const [own, setOwn] = useState(0);
    const index = controlled ?? own;
    const [p, setP] = useState(0);
    const reduced = useReducedMotion();
    const hold = useRef(false);
    const go = (i) => { const n = loop ? (i + count) % count : Math.max(0, Math.min(count - 1, i)); setP(0); setOwn(n); onChange?.(n); };

    useEffect(() => {
        setP(0);
        let raf, last = performance.now(), v = 0, done = false;
        const tick = (now) => {
            const dt = (now - last) / 1000; last = now;
            if (!paused && !hold.current && !done) {
                v += dt / duration;
                if (v >= 1) { done = true; go(index + 1); return; }
                setP(v);
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [index, duration, paused]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <div className={`flex gap-1.5 ${className}`} onPointerDown={() => (hold.current = true)} onPointerUp={() => (hold.current = false)} onPointerEnter={() => (hold.current = true)} onPointerLeave={() => (hold.current = false)}>
            {Array.from({ length: count }, (_, i) => (
                <button key={i} type="button" onClick={() => go(i)} aria-label={`Part ${i + 1} of ${count}`} aria-current={i === index ? 'step' : undefined} className="group relative h-6 flex-1 focus-visible:outline focus-visible:outline-1 focus-visible:outline-orange">
                    <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden bg-cream/15">
                        <span className="block h-full bg-cream" style={{ width: `${i < index ? 100 : i === index ? (reduced ? 100 : p * 100) : 0}%` }} />
                    </span>
                </button>
            ))}
        </div>
    );
}
export default StoryProgress;
