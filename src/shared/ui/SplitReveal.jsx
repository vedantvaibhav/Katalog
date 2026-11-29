// SplitReveal: words (or letters) rise out of a hairline mask, one after another, as the line
// is scrolled to. The whole sentence stays readable to screen readers.
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { useRef } from 'react';

export function SplitReveal({ text, as: Tag = 'p', by = 'word', className = '', stagger, delay = 0, once = true, amount = 0.5 }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once, amount });
    const reduced = useReducedMotion();
    const words = text.split(' ');
    const step = stagger ?? (by === 'char' ? 0.025 : 0.06);
    let i = 0;
    return (
        <Tag ref={ref} className={className} aria-label={text}>
            {words.map((w, wi) => (
                <span key={wi} aria-hidden="true" className="inline-block whitespace-nowrap">
                    {(by === 'char' ? [...w] : [w]).map((part, pi) => {
                        const n = i++;
                        return (
                            <span key={pi} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                                <motion.span
                                    className="inline-block will-change-transform"
                                    initial={reduced ? false : { y: '110%', opacity: 0, filter: 'blur(6px)' }}
                                    animate={inView || reduced ? { y: '0%', opacity: 1, filter: 'blur(0px)' } : undefined}
                                    transition={{ duration: 1.1, ease: [0.19, 1, 0.22, 1], delay: delay + n * step }}
                                >{part}</motion.span>
                            </span>
                        );
                    })}
                    {wi < words.length - 1 && ' '}
                </span>
            ))}
        </Tag>
    );
}
export default SplitReveal;
