// The pages' one entrance: a fade-up of 12px over 450ms, staggered 40ms by `i`, once, when it
// scrolls into view (or straight away with `now`). Reduced motion shows it in place.
import { motion, useReducedMotion } from 'framer-motion';

export const EASE = [0.2, 0.7, 0.1, 1];
export const fade = (i = 0) => ({ duration: 0.45, ease: EASE, delay: i * 0.04 });

export function Rise({ as = 'div', i = 0, now = false, className = '', children, ...rest }) {
    const reduce = useReducedMotion();
    const Comp = motion[as] || motion.div;
    const shown = { opacity: 1, y: 0 };
    return (
        <Comp
            className={className}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            {...(now ? { animate: shown } : { whileInView: shown, viewport: { once: true, amount: 0.15 } })}
            transition={fade(i)}
            {...rest}
        >{children}</Comp>
    );
}
