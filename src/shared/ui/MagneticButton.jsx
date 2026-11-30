// MagneticButton: leans toward the pointer as it comes near, and springs back when it leaves.
// Renders a real <button>, or an <a> when given href. Takes the .btn / .btn-ghost classes.
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useRef } from 'react';

export function MagneticButton({ children, href, strength = 0.35, className = 'btn', ...rest }) {
    const ref = useRef(null);
    const reduced = useReducedMotion();
    const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 16, mass: 0.4 });
    const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 16, mass: 0.4 });
    const move = (e) => {
        if (reduced || e.pointerType === 'touch') return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => { x.set(0); y.set(0); };
    const Comp = href ? motion.a : motion.button;
    return (
        <Comp ref={ref} href={href} type={href ? undefined : 'button'} onPointerMove={move} onPointerLeave={leave} style={{ x, y }} className={`${className} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange`} {...rest}>
            <motion.span className="inline-flex items-center gap-2" style={{ x: useSpringHalf(x), y: useSpringHalf(y) }}>{children}</motion.span>
        </Comp>
    );
}
// the label moves a little further than the button, for depth
function useSpringHalf(v) { return useSpring(v, { stiffness: 260, damping: 18 }); }
export default MagneticButton;
