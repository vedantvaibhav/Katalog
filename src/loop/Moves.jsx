// The four moves, pinned: the page holds still while scrolling walks through
// Product → Goal → Autonomous loops → Outcomes.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { LOOP } from '../shared/copy.js';
import { crop, DOORS, measureLine, STATIONS } from './data.js';
import { Tile } from './fx.jsx';

const MORE = [
    'Captured exactly as it is: the fabric, the fit, the face. Everything around it can change, again and again. The product never does.',
    'Not "make some pictures". An outcome. Move the dial and watch what the loop starts to chase.',
    'Brief, make, check twice, check by hand, publish, measure, remember, go again. Every turn starts where the last one left off.',
    'Three ways out of the loop. Open a door.'
];

const PRODUCT = crop('catalog', 0.5, 0.5 / 3 + 1 / 3 - 0.02, 1 / 3);

// ---- 01: the product, captured exactly ---------------------------------------------------------
function ProductVisual() {
    const reduce = useReducedMotion();
    const marks = [['Fabric', 'kept', '18%', '58%', 'left'], ['Fit', 'kept', '78%', '40%', 'right'], ['Face', 'kept', '70%', '12%', 'right']];
    return (
        <div className="relative mx-auto aspect-[4/5] h-full max-h-full w-auto max-w-full">
            <Tile crop={PRODUCT} className="absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-night/60 via-transparent to-transparent" />
            {/* viewfinder corners */}
            {['left-2 top-2 border-l border-t', 'right-2 top-2 border-r border-t', 'left-2 bottom-2 border-l border-b', 'right-2 bottom-2 border-r border-b'].map((c) => (
                <span key={c} className={`absolute h-6 w-6 border-orange ${c}`} />
            ))}
            {!reduce && (
                <motion.div className="absolute inset-x-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #ff8a3d, transparent)', boxShadow: '0 0 24px 4px rgba(255,91,15,.55)' }}
                    initial={{ top: '0%' }} animate={{ top: ['0%', '100%', '0%'] }} transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }} />
            )}
            {marks.map(([k, v, x, y, side], i) => (
                <motion.div key={k} className="absolute flex items-center gap-2" style={{ left: x, top: y, flexDirection: side === 'left' ? 'row' : 'row-reverse', transform: side === 'left' ? 'translateX(-10%)' : 'translateX(-90%)' }}
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 + i * 0.35, type: 'spring', stiffness: 260, damping: 18 }}>
                    <span className="relative flex h-3 w-3 items-center justify-center"><span className="absolute h-3 w-3 animate-ping rounded-full bg-orange/60" /><span className="h-2 w-2 rounded-full bg-orange" /></span>
                    <span className="whitespace-nowrap bg-night/80 px-2 py-1 text-[12px] text-cream backdrop-blur"><b className="font-medium">{k}</b> <span className="text-orange">{v}</span></span>
                </motion.div>
            ))}
        </div>
    );
}

// ---- 02: the goal dial -------------------------------------------------------------------------
function GoalVisual({ goal, setGoal }) {
    const svg = useRef(null);
    const ang = Math.PI * (1 - goal); // pi = sales (left), 0 = eyeballs (right)
    const cx = 160, cy = 160, r = 130;
    const nx = cx + Math.cos(ang) * (r - 18), ny = cy - Math.sin(ang) * (r - 18);
    const drag = (e) => {
        const b = svg.current.getBoundingClientRect();
        const x = ((e.clientX - b.left) / b.width) * 320 - cx, y = cy - ((e.clientY - b.top) / b.height) * 190;
        let a = Math.atan2(Math.max(y, 0), x);
        setGoal(Math.round(Math.min(1, Math.max(0, 1 - a / Math.PI)) * 100) / 100);
    };
    const metrics = [
        ['Conversion', 1 - goal], ['Add-to-cart', 0.15 + 0.75 * (1 - goal)], ['Thumb-stops', goal], ['Shares and saves', 0.15 + 0.75 * goal]
    ];
    const aim = goal < 0.35 ? 'sales' : goal > 0.65 ? 'eyeballs' : 'both, weighted';
    return (
        <div className="mx-auto flex h-full w-full max-w-[440px] flex-col justify-center">
            <svg ref={svg} viewBox="0 0 320 190" className="w-full touch-none select-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={(e) => e.buttons && drag(e)} aria-hidden="true">
                <defs>
                    <linearGradient id="dialg" x1="0" x2="1"><stop offset="0" stopColor="#8f0f08" /><stop offset=".5" stopColor="#ff5b0f" /><stop offset="1" stopColor="#ffb27a" /></linearGradient>
                    <filter id="dialglow"><feGaussianBlur stdDeviation="5" /></filter>
                </defs>
                <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="rgba(246,239,230,.12)" strokeWidth="14" />
                <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="url(#dialg)" strokeWidth="14" strokeDasharray={`${Math.PI * r}`} strokeDashoffset={Math.PI * r * (1 - goal)} filter="url(#dialglow)" opacity=".7" />
                <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="url(#dialg)" strokeWidth="3" />
                {Array.from({ length: 21 }, (_, i) => { const a = Math.PI * (1 - i / 20), l = i % 5 ? 8 : 16; return <line key={i} x1={cx + Math.cos(a) * (r - 14)} y1={cy - Math.sin(a) * (r - 14)} x2={cx + Math.cos(a) * (r - 14 - l)} y2={cy - Math.sin(a) * (r - 14 - l)} stroke="rgba(246,239,230,.35)" strokeWidth="1" />; })}
                <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#f6efe6" strokeWidth="2" />
                <circle cx={cx} cy={cy} r="9" fill="#ff5b0f" />
                <circle cx={nx} cy={ny} r="7" fill="#f6efe6" />
                <text x={cx - r} y={cy + 26} fill="#f6efe6" fontFamily="Bebas Neue" fontSize="22" textAnchor="start">Sales</text>
                <text x={cx + r} y={cy + 26} fill="#f6efe6" fontFamily="Bebas Neue" fontSize="22" textAnchor="end">Eyeballs</text>
            </svg>
            <label className="mt-3 block">
                <span className="sr-only">Goal, from more sales to more eyeballs</span>
                <input type="range" min="0" max="100" value={Math.round(goal * 100)} onChange={(e) => setGoal(+e.target.value / 100)} className="loop-range w-full" />
            </label>
            <p className="mt-3 text-[13px] text-cream-3">The loop chases <span className="text-orange">{aim}</span></p>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                {metrics.map(([k, w]) => (
                    <div key={k}>
                        <div className="flex justify-between text-[12px] text-cream-2"><span>{k}</span><span className="tabular-nums text-cream-3">{Math.round(w * 100)}</span></div>
                        <div className="mt-1 h-[3px] bg-cream/10"><div className="h-full bg-orange transition-[width] duration-300" style={{ width: `${w * 100}%`, boxShadow: '0 0 10px rgba(255,91,15,.7)' }} /></div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ---- 03: the loop itself -----------------------------------------------------------------------
export function LoopRing({ goal, running = true, compact = false }) {
    const reduce = useReducedMotion();
    const STEP = 1300, N = STATIONS.length;
    const [idx, setIdx] = useState(0);
    const [gen, setGen] = useState(1);
    const dot = useRef(null), trail = useRef(null);
    const cx = 200, cy = 200, r = 132, C = 2 * Math.PI * r;
    useEffect(() => {
        if (!running) return;
        if (reduce) {
            const iv = setInterval(() => setIdx((i) => { const n = (i + 1) % N; if (!n) setGen((g) => g + 1); return n; }), STEP * 1.6);
            return () => clearInterval(iv);
        }
        let raf, start = performance.now() - idx * STEP, last = idx;
        const tick = (now) => {
            const t = Math.max(0, (now - start) / STEP);
            const a = -Math.PI / 2 + (t % N) / N * Math.PI * 2;
            dot.current?.setAttribute('transform', `translate(${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r})`);
            trail.current?.setAttribute('stroke-dashoffset', `${C - ((t % N) / N) * C}`);
            const k = Math.floor(t) % N;
            if (k !== last) { last = k; setIdx(k); if (k === 0) setGen((g) => g + 1); }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [running, reduce]);
    const st = STATIONS[idx];
    return (
        <div className="mx-auto flex h-full w-full max-w-[460px] flex-col items-center justify-center">
            <svg viewBox="-40 -6 480 412" className="w-full max-w-[min(100%,56svh)]" role="img" aria-label="The loop: brief, generate in Sloosh, two AI quality checks, a human check, publish in batches, measure, remember in The Warehouse, and again.">
                <defs>
                    <radialGradient id="ringcore"><stop offset="0" stopColor="#ff5b0f" stopOpacity=".35" /><stop offset="1" stopColor="#ff5b0f" stopOpacity="0" /></radialGradient>
                    <filter id="ringglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
                </defs>
                <circle cx={cx} cy={cy} r="110" fill="url(#ringcore)" />
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(246,239,230,.14)" strokeWidth="1" />
                <circle ref={trail} cx={cx} cy={cy} r={r} fill="none" stroke="#ff5b0f" strokeWidth="2" strokeDasharray={C} strokeDashoffset={reduce ? C - ((idx + 1) / N) * C : C} transform={`rotate(-90 ${cx} ${cy})`} opacity=".8" />
                {STATIONS.map((s, i) => {
                    const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
                    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
                    const lx = cx + Math.cos(a) * (r + 30), ly = cy + Math.sin(a) * (r + 30) + 5;
                    const on = i === idx, done = i < idx;
                    const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
                    return (
                        <g key={s.k}>
                            {on && <circle cx={x} cy={y} r="16" fill="#ff5b0f" filter="url(#ringglow)" opacity=".9" />}
                            <circle cx={x} cy={y} r={on ? 9 : 6} fill={on ? '#ff5b0f' : done ? '#cc330a' : '#140806'} stroke={on || done ? '#ff8a3d' : 'rgba(246,239,230,.4)'} strokeWidth="1.5" style={{ transition: 'all .4s' }} />
                            <text x={lx} y={ly} textAnchor={anchor} fontFamily="Bebas Neue" fontSize="19" letterSpacing=".5" fill={on ? '#ff5b0f' : 'rgba(246,239,230,.7)'} style={{ transition: 'fill .4s' }}>{s.k}</text>
                        </g>
                    );
                })}
                {!reduce && <g ref={dot}><circle r="10" fill="#ffd2a8" filter="url(#ringglow)" /><circle r="4" fill="#fff4ea" /></g>}
                <text x={cx} y={cy - 18} textAnchor="middle" fontFamily="Geist" fontSize="12" letterSpacing="2" fill="rgba(246,239,230,.5)">GENERATION</text>
                <text x={cx} y={cy + 34} textAnchor="middle" fontFamily="Bebas Neue" fontSize="64" fill="#f6efe6">{String(gen).padStart(2, '0')}</text>
            </svg>
            {!compact && (
                <div className="mt-2 min-h-[64px] w-full max-w-[400px] text-center" aria-live="polite">
                    <AnimatePresence mode="wait">
                        <motion.p key={st.k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }} className="text-[14px] leading-snug text-cream-2">
                            <span className="brand mr-2 text-[18px] text-orange">{st.k}</span>{st.line || measureLine(goal)}
                        </motion.p>
                    </AnimatePresence>
                </div>
            )}
        </div>
    );
}

// ---- 04: three doors ---------------------------------------------------------------------------
function Doors() {
    const [open, setOpen] = useState(0);
    return (
        <div className="mx-auto flex h-full w-full max-w-[520px] flex-col justify-center md:max-w-[680px]">
            <div className="grid grid-cols-3 gap-2 md:gap-3" role="tablist" aria-label="Outcomes">
                {DOORS.map((d, i) => {
                    const on = open === i;
                    return (
                        <button key={d.k} type="button" role="tab" aria-selected={on} onClick={() => setOpen(i)} onMouseEnter={() => setOpen(i)}
                            className="group relative aspect-[2/3.4] max-h-[44svh] md:max-h-[58svh] w-full text-left outline-none focus-visible:ring-1 focus-visible:ring-orange" style={{ perspective: 900 }}>
                            <div className="absolute inset-0 overflow-hidden border border-orange/40">
                                <Tile crop={d.img} light="Warm" className="absolute inset-0" />
                                <div className="absolute inset-0" style={{ background: 'radial-gradient(80% 60% at 50% 100%, rgba(255,91,15,.55), transparent 70%)', mixBlendMode: 'screen' }} />
                            </div>
                            <motion.div className="absolute inset-0 origin-left border border-cream/15 bg-night-2"
                                animate={{ rotateY: on ? -78 : -14 }} transition={{ type: 'spring', stiffness: 90, damping: 16 }}
                                style={{ transformStyle: 'preserve-3d', backgroundImage: 'linear-gradient(180deg,#1f0504,#140806 60%,#0b0403)' }}>
                                <span className="absolute right-2 top-1/2 h-2 w-2 rounded-full bg-orange/80" />
                                <span className="absolute inset-y-0 right-0 w-px bg-orange shadow-[0_0_18px_4px_rgba(255,91,15,.6)]" />
                            </motion.div>
                            <span className={`brand absolute inset-x-0 -bottom-9 text-center text-[clamp(16px,4.6vw,24px)] transition-colors ${on ? 'text-orange' : 'text-cream-2'}`}>{d.k}</span>
                        </button>
                    );
                })}
            </div>
            <div className="mt-14 min-h-[66px]">
                <AnimatePresence mode="wait">
                    <motion.p key={open} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="font-serif text-[20px] italic leading-tight text-cream md:text-[24px]">{DOORS[open].line}</motion.p>
                </AnimatePresence>
            </div>
        </div>
    );
}

export function Moves({ goal, setGoal }) {
    const wrap = useRef(null);
    const [step, setStep] = useState(0);
    const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
    useMotionValueEvent(scrollYProgress, 'change', (p) => setStep(Math.min(3, Math.max(0, Math.floor(p * 4 * 0.999)))));
    const glow = useTransform(scrollYProgress, [0, 1], ['50% 120%', '50% 80%']);

    const go = (i) => {
        const el = wrap.current, top = el.getBoundingClientRect().top + scrollY, span = el.offsetHeight - innerHeight;
        const y = top + span * ((i + 0.5) / 4);
        window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
    };

    const s = LOOP[step];
    const visual = [<ProductVisual key="p" />, <GoalVisual key="g" goal={goal} setGoal={setGoal} />, <LoopRing key="l" goal={goal} />, <Doors key="d" />][step];

    return (
        <section ref={wrap} id="moves" className="relative" style={{ height: '460vh' }} aria-label="How the loop works">
            <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
                <motion.div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(70% 45% at var(--p), rgba(204,51,10,.35), rgba(143,15,8,.12) 45%, transparent 75%)', '--p': glow }} />
                <nav className="wrap relative z-10 grid w-full grid-cols-4 gap-2 pt-5 md:gap-4 md:pt-8" aria-label="The four moves">
                    {LOOP.map((m, i) => (
                        <button key={m.key} type="button" onClick={() => go(i)} className="group text-left" aria-current={i === step ? 'step' : undefined}>
                            <div className="h-[2px] overflow-hidden bg-cream/10">
                                <motion.div className="h-full bg-orange" style={{ scaleX: useTransform(scrollYProgress, [i / 4, (i + 1) / 4], [0, 1]), transformOrigin: 'left' }} />
                            </div>
                            <div className={`mt-2 flex items-baseline gap-2 transition-colors ${i === step ? 'text-cream' : 'text-cream-3 group-hover:text-cream-2'}`}>
                                <span className="text-[11px] tabular-nums text-orange">{m.n}</span>
                                <span className="brand hidden text-[20px] sm:inline">{m.title}</span>
                            </div>
                        </button>
                    ))}
                </nav>
                <div className="wrap relative z-10 grid min-h-0 w-full flex-1 grid-rows-[minmax(0,1fr)_auto] gap-4 pb-6 pt-4 md:grid-cols-[1.1fr_1fr] md:grid-rows-1 md:items-center md:gap-12 md:pb-10">
                    <div className="relative min-h-0 md:order-2 md:h-[70vh]">
                        <AnimatePresence mode="wait">
                            <motion.div key={step} className="absolute inset-0 flex items-center justify-center"
                                initial={{ opacity: 0, scale: 0.94, filter: 'blur(10px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 1.04, filter: 'blur(10px)' }}
                                transition={{ duration: 0.55, ease: [0.19, 1, 0.22, 1] }}>{visual}</motion.div>
                        </AnimatePresence>
                    </div>
                    <div className="relative md:order-1">
                        <AnimatePresence mode="wait">
                            <motion.div key={step} initial="in" animate="on" exit="out" variants={{ in: {}, on: { transition: { staggerChildren: 0.07 } }, out: {} }}>
                                <motion.p variants={{ in: { opacity: 0, y: 10 }, on: { opacity: 1, y: 0 }, out: { opacity: 0 } }} className="text-[13px] text-orange">{s.n} / 04</motion.p>
                                <h2 className="brand mt-1 overflow-hidden text-[clamp(52px,14vw,150px)] leading-[.84] md:text-[clamp(64px,8vw,150px)]">
                                    <motion.span className="inline-block" variants={{ in: { y: '100%' }, on: { y: 0, transition: { duration: 0.7, ease: [0.19, 1, 0.22, 1] } }, out: { y: '-100%', transition: { duration: 0.3 } } }}>{s.title}<span className="dot">.</span></motion.span>
                                </h2>
                                <motion.p variants={{ in: { opacity: 0, y: 14 }, on: { opacity: 1, y: 0 }, out: { opacity: 0 } }} className="mt-3 max-w-[30ch] font-serif text-[21px] italic leading-[1.15] text-cream md:mt-5 md:text-[30px]">{s.line}</motion.p>
                                <motion.p variants={{ in: { opacity: 0, y: 14 }, on: { opacity: 1, y: 0 }, out: { opacity: 0 } }} className="mt-2 max-w-[44ch] text-[14px] leading-snug text-cream-2 md:mt-4 md:text-[16px]">{MORE[step]}</motion.p>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </section>
    );
}
