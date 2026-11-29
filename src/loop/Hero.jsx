// The hero: one product, unlimited catalogs. A glowing core with picture tiles circling it
// (three.js, loaded lazily); a still ring of the same tiles for reduced motion, no WebGL, or
// while the scene loads.
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ORBIT } from './data.js';
import { Split, Tile } from './fx.jsx';

function StillOrbit() {
    const n = 12;
    return (
        <div aria-hidden="true" className="absolute inset-0">
            <div className="absolute left-1/2 top-1/2 h-[42vmin] w-[42vmin] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,240,225,.95) 0%, rgba(255,150,80,.75) 9%, rgba(255,91,15,.35) 26%, rgba(143,15,8,.1) 52%, transparent 70%)' }} />
            <div className="absolute left-1/2 top-1/2 h-[30vmin] w-[78vmin] max-w-[92%] -translate-x-1/2 -translate-y-1/2 -rotate-[9deg] rounded-[50%] border border-orange/40" />
            {ORBIT.slice(0, n).map((c, i) => {
                const a = (i / n) * Math.PI * 2 + 0.3;
                const x = Math.cos(a) * 40, y = Math.sin(a) * 15 - Math.cos(a) * 6;
                const front = Math.sin(a) > 0;
                return (
                    <Tile key={i} crop={c} className="absolute h-[15vmin] max-h-[120px] w-[12vmin] max-w-[96px] border border-orange-glow/50"
                        style={{ left: `${50 + x}%`, top: `${50 + y}%`, transform: 'translate(-50%,-50%)', opacity: front ? 1 : 0.5, zIndex: front ? 2 : 0 }} />
                );
            })}
        </div>
    );
}

export function Hero() {
    const reduce = useReducedMotion();
    const box = useRef(null), canvas = useRef(null), api = useRef(null), section = useRef(null);
    const [ready, setReady] = useState(false);
    const [spins, setSpins] = useState(0);
    const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] });
    const orbitY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
    const orbitO = useTransform(scrollYProgress, [0, 0.85], [1, 0]);
    const textY = useTransform(scrollYProgress, [0, 1], ['0%', '-30%']);

    useEffect(() => {
        if (reduce) return;
        let dead = false, io;
        const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
        if (!gl) return;
        import('./orbit.js').then(async ({ startOrbit }) => {
            if (dead) return;
            const o = await startOrbit(canvas.current, ORBIT, { onReady: () => !dead && setReady(true) });
            if (dead) { o.dispose(); return; }
            api.current = o;
            io = new IntersectionObserver(([e]) => o.setRunning(e.isIntersecting && !document.hidden), { threshold: 0 });
            io.observe(box.current);
            const vis = () => o.setRunning(!document.hidden);
            document.addEventListener('visibilitychange', vis);
            o._vis = vis;
        }).catch(() => {});
        return () => {
            dead = true; io?.disconnect();
            if (api.current) { document.removeEventListener('visibilitychange', api.current._vis); api.current.dispose(); api.current = null; }
        };
    }, [reduce]);

    const whispers = ['Give us one thing you sell. We grow every picture it could ever need, and keep learning which one sells it best.', 'Faster. The loop never stops; it only learns.', 'Every turn of the ring is a generation: made, checked, shown, measured, remembered.', 'You found the core. That is The Warehouse: everything we learn about your product lives here.'];

    return (
        <section ref={section} className="relative -mt-[64px] h-[100svh] min-h-[620px] overflow-hidden">
            <div aria-hidden="true" className="absolute inset-0" style={{ background: 'radial-gradient(120% 60% at 50% 105%, #eb6312 0%, #cc330a 18%, #8f0f08 38%, #1f0504 62%, #0b0403 80%)' }} />
            <motion.div ref={box} style={{ y: reduce ? 0 : orbitY, opacity: reduce ? 1 : orbitO }} className="absolute inset-x-0 top-[40px] h-[64%] md:left-[34%] md:top-[2%] md:h-[80%]">
                <div className={`absolute inset-0 transition-opacity duration-[1600ms] ${ready ? 'opacity-0' : 'opacity-100'}`}><StillOrbit /></div>
                {!reduce && <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-[1600ms] ${ready ? 'opacity-100' : 'opacity-0'}`} />}
                <button type="button" onClick={() => { api.current?.burst(); setSpins((s) => s + 1); }}
                    className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline focus-visible:outline-1 focus-visible:outline-orange"
                    aria-label="Spin the loop" />
            </motion.div>
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-night via-night/70 to-transparent md:h-[45%]" />
            <motion.div style={{ y: reduce ? 0 : textY }} className="wrap absolute inset-x-0 bottom-0 pb-10 md:pb-14">
                <h1 className="brand text-[clamp(76px,22vw,210px)] leading-[.82] text-cream md:text-[clamp(96px,11.5vw,220px)]">
                    <Split text="One product." className="block" />
                    <span className="block"><Split text="Unlimited" delay={0.18} className="md:inline" /> <Split text="catalogs" delay={0.3} className="md:inline" /><motion.span initial={reduce ? false : { opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1, type: 'spring', stiffness: 300, damping: 14 }} className="dot inline-block">.</motion.span></span>
                </h1>
                <motion.p key={Math.min(spins, 3)} initial={reduce ? false : { opacity: 0, y: 8, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 1.2, delay: spins ? 0 : 0.8 }}
                    className="mt-5 max-w-[34ch] font-serif text-[22px] italic leading-[1.2] text-cream-2 md:text-[30px]" aria-live="polite">
                    {whispers[Math.min(spins, 3)]}
                </motion.p>
            </motion.div>
        </section>
    );
}
