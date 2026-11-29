// Small effects the loop page shares: smooth scroll, split-text reveals, number tickers,
// the pointer's glow, magnetic buttons, and the crop tile.
import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { cropStyle, LIGHT_LOOK } from './data.js';

export function useLenis() {
    const reduce = useReducedMotion();
    useEffect(() => {
        if (reduce) return;
        let lenis, raf, dead = false;
        import('lenis').then(({ default: Lenis }) => {
            if (dead) return;
            lenis = new Lenis({ duration: 1.15, smoothWheel: true, easing: (t) => 1 - Math.pow(1 - t, 4) });
            window.__lenis = lenis;
            const tick = (t) => { lenis.raf(t); raf = requestAnimationFrame(tick); };
            raf = requestAnimationFrame(tick);
        });
        return () => { dead = true; cancelAnimationFrame(raf); lenis?.destroy(); window.__lenis = null; };
    }, [reduce]);
}

// Words rise out of their own line, one after another. The trigger is the whole line (the
// words themselves start clipped, so they can never be "in view" on their own).
export function Split({ text, as: Tag = 'span', className = '', delay = 0, stagger = 0.06, once = true, children }) {
    const reduce = useReducedMotion();
    const ref = useRef(null);
    const inView = useInView(ref, { once, amount: 0.2 });
    const words = text.split(' ');
    return (
        <Tag ref={ref} className={className} aria-label={text}>
            {words.map((w, i) => (
                <span key={i} aria-hidden="true" className="-mt-[.12em] inline-block overflow-hidden pb-[.06em] pt-[.12em] align-bottom">
                    <motion.span
                        className="inline-block will-change-transform"
                        initial={reduce ? false : { y: '110%', rotate: 4 }}
                        animate={inView || reduce ? { y: '0%', rotate: 0 } : { y: '110%', rotate: 4 }}
                        transition={{ duration: 0.9, ease: [0.19, 1, 0.22, 1], delay: delay + i * stagger }}
                    >{w}{i < words.length - 1 ? '\u00a0' : ''}</motion.span>
                </span>
            ))}
            {children}
        </Tag>
    );
}

// Counts up to a number when it comes into view. `value` like "5,000+", "114%", "50%".
export function Ticker({ value, className = '' }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, amount: 0.6 });
    const reduce = useReducedMotion();
    const m = /^([^\d]*)([\d,.]+)(.*)$/.exec(value);
    const target = m ? parseFloat(m[2].replace(/,/g, '')) : 0;
    const [n, setN] = useState(reduce ? target : 0);
    useEffect(() => {
        if (!inView || reduce) { if (reduce) setN(target); return; }
        const c = animate(0, target, { duration: 1.8, ease: [0.16, 1, 0.3, 1], onUpdate: setN });
        return () => c.stop();
    }, [inView, reduce, target]);
    if (!m) return <span className={className}>{value}</span>;
    return <span ref={ref} className={className} aria-label={value}><span aria-hidden="true">{m[1]}{Math.round(n).toLocaleString('en-US')}{m[3]}</span></span>;
}

// A soft ember glow that follows a fine pointer.
export function CursorGlow() {
    const x = useMotionValue(-400), y = useMotionValue(-400);
    const sx = useSpring(x, { stiffness: 120, damping: 20, mass: 0.6 });
    const sy = useSpring(y, { stiffness: 120, damping: 20, mass: 0.6 });
    const [on, setOn] = useState(false);
    useEffect(() => {
        if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        setOn(true);
        const mv = (e) => { x.set(e.clientX); y.set(e.clientY); };
        addEventListener('pointermove', mv, { passive: true });
        return () => removeEventListener('pointermove', mv);
    }, [x, y]);
    if (!on) return null;
    return (
        <motion.div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-30 h-[520px] w-[520px] rounded-full mix-blend-screen"
            style={{ x: sx, y: sy, translateX: '-50%', translateY: '-50%', background: 'radial-gradient(circle, rgba(255,91,15,.16) 0%, rgba(204,51,10,.07) 35%, transparent 68%)' }} />
    );
}

// A link or button that leans toward the pointer.
export function Magnetic({ as = 'a', className = '', children, ...rest }) {
    const ref = useRef(null);
    const x = useSpring(0, { stiffness: 200, damping: 15 }), y = useSpring(0, { stiffness: 200, damping: 15 });
    const Comp = as === 'a' ? motion.a : motion.button;
    return (
        <Comp ref={ref} className={className} style={{ x, y }}
            onPointerMove={(e) => {
                if (e.pointerType !== 'mouse') return;
                const r = ref.current.getBoundingClientRect();
                x.set((e.clientX - r.left - r.width / 2) * 0.25); y.set((e.clientY - r.top - r.height / 2) * 0.35);
            }}
            onPointerLeave={() => { x.set(0); y.set(0); }}
            {...rest}>{children}</Comp>
    );
}

// A picture tile cut from a crop, graded by a light.
export function Tile({ crop, light, mirror, strength = 1, className = '', children, style }) {
    const look = light ? LIGHT_LOOK[light] : null;
    return (
        <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative '}overflow-hidden bg-night-2 ${className}`} style={style}>
            <div className="absolute inset-0 bg-no-repeat" style={{ ...cropStyle(crop), filter: look?.filter, transform: mirror ? 'scaleX(-1)' : undefined }} />
            {look && <div className="absolute inset-0" style={{ background: look.tint, mixBlendMode: look.blend, opacity: strength }} />}
            {children}
        </div>
    );
}
