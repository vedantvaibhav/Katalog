// Step 4: the result, as full-screen story cards. Tap the right to go on, the left to go back,
// swipe, or use the arrow keys. Holding a card (or the pause button) stops the clock.
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { FEELING_LINE, LEVEL_WORD } from './profile.js';
import { Burst, Rings, HalfMoon, Wave, Sparkles, EmotionMap, NumberTicker } from './ui.jsx';

const DUR = 9000;

export function Story({ r, onClose, onSave, onCopy, saveState, copyState }) {
    const reduce = useReducedMotion();
    const cards = makeCards(r, { onSave, onCopy, saveState, copyState, onClose });
    const [i, setI] = useState(0);
    const [p, setP] = useState(0);
    const [paused, setPaused] = useState(!!reduce);
    const held = useRef(false);
    const down = useRef(null);
    const box = useRef(null);
    const last = cards.length - 1;

    const go = useCallback((n) => { if (n < 0) n = 0; if (n > last) n = last; setI(n); setP(0); }, [last]);

    useEffect(() => { box.current?.focus({ preventScroll: true }); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);

    // the clock
    useEffect(() => {
        if (paused || i === last) return;
        let raf, t0 = performance.now() - p * DUR;
        const tick = (t) => {
            if (held.current) { t0 = t - p * DUR; raf = requestAnimationFrame(tick); return; }
            const np = (t - t0) / DUR;
            if (np >= 1) { go(i + 1); return; }
            setP(np); raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [i, paused]);

    useEffect(() => {
        const k = (e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
            else if (e.key === 'Escape') onClose();
            else if (e.key === ' ' && !e.target.closest?.('button,a')) { e.preventDefault(); setPaused((v) => !v); }
        };
        window.addEventListener('keydown', k);
        return () => window.removeEventListener('keydown', k);
    }, [i, go, onClose]);

    const onDown = (e) => { if (e.target.closest('button,a')) return; down.current = { x: e.clientX, y: e.clientY, t: performance.now() }; held.current = true; };
    const onUp = (e) => {
        held.current = false;
        const d = down.current; down.current = null;
        if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y, dt = performance.now() - d.t;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return go(i + (dx < 0 ? 1 : -1));
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 400) {
            const rect = box.current.getBoundingClientRect();
            go(i + (e.clientX - rect.left < rect.width * 0.3 ? -1 : 1));
        }
    };

    const card = cards[i];
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Your product photos, as a story">
            <div
                ref={box} tabIndex={-1}
                onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { held.current = false; down.current = null; }}
                className={`relative h-[100svh] w-full select-none overflow-hidden outline-none md:h-[min(94vh,920px)] md:w-auto md:aspect-[9/16] ${card.bg}`}
                style={{ touchAction: 'pan-y', containerType: 'inline-size' }}
            >
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div key={i}
                        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
                        className="absolute inset-0"
                    >
                        {card.body}
                    </motion.div>
                </AnimatePresence>

                {/* progress, like stories */}
                <div className="absolute inset-x-0 top-0 z-10 flex gap-1 px-3 pt-3" aria-hidden="true">
                    {cards.map((c, j) => (
                        <span key={j} className={`h-[3px] flex-1 overflow-hidden ${card.dark ? 'bg-cream/25' : 'bg-night/20'}`}>
                            <span className={`block h-full ${card.dark ? 'bg-cream' : 'bg-night'}`} style={{ transform: `scaleX(${j < i ? 1 : j === i ? (i === last ? 1 : paused && p === 0 ? 0.04 : p) : 0})`, transformOrigin: 'left' }} />
                        </span>
                    ))}
                </div>
                <div className={`absolute inset-x-0 top-5 z-10 flex items-center justify-between px-3 ${card.dark ? 'text-cream' : 'text-night'}`}>
                    <span className="text-[12px] tabular-nums opacity-70" aria-live="polite">{i + 1} / {cards.length}<span className="sr-only">: {card.label}</span></span>
                    <span className="flex gap-1">
                        {i !== last && (
                            <button type="button" onClick={() => setPaused((v) => !v)} className="grid h-11 w-11 place-items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange" aria-label={paused ? 'Play' : 'Pause'}>
                                {paused ? <svg viewBox="0 0 16 16" className="h-4 w-4"><path fill="currentColor" d="M4 2l10 6-10 6z" /></svg> : <svg viewBox="0 0 16 16" className="h-4 w-4"><path fill="currentColor" d="M3 2h4v12H3zM9 2h4v12H9z" /></svg>}
                            </button>
                        )}
                        <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center text-[26px] leading-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange" aria-label="Close the story">×</button>
                    </span>
                </div>
                {/* keyboard and screen reader nav */}
                <div className={`absolute bottom-3 right-3 z-10 hidden gap-1 md:flex ${card.dark ? 'text-cream' : 'text-night'}`}>
                    <button type="button" onClick={() => go(i - 1)} disabled={i === 0} className="grid h-10 w-10 place-items-center border border-current opacity-60 hover:opacity-100 disabled:opacity-20" aria-label="Previous card">←</button>
                    <button type="button" onClick={() => go(i + 1)} disabled={i === last} className="grid h-10 w-10 place-items-center border border-current opacity-60 hover:opacity-100 disabled:opacity-20" aria-label="Next card">→</button>
                </div>
            </div>
        </div>
    );
}

// --- the cards ---------------------------------------------------------------------------

const rise = (d = 0) => ({ initial: { opacity: 0, y: 26 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.8, ease: [0.19, 1, 0.22, 1] } });
const Kicker = ({ children, className = '' }) => <motion.p {...rise(0.05)} className={`brand text-[26px] opacity-75 ${className}`}>{children}</motion.p>;
const Pad = ({ children, className = '' }) => <div className={`relative flex h-full flex-col px-6 pb-8 pt-20 md:pb-16 ${className}`}>{children}</div>;

function makeCards(r, { onSave, onCopy, saveState, copyState, onClose }) {
    const want = r.answers.feeling;
    const same = want === r.today;
    return [
        {
            label: 'Your product photos feel like', dark: true, bg: 'bg-night',
            body: (
                <Pad>
                    <div className="embers" />
                    <motion.div initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 1.2, ease: [0.19, 1, 0.22, 1] }} className="pointer-events-none absolute -right-28 top-[30%] h-[300px] w-[300px] motion-safe:animate-[spin_60s_linear_infinite]">
                        <Burst className="h-full w-full" points={18} color="#8f0f08" />
                    </motion.div>
                    <Kicker className="relative text-cream">We read {r.items.length} photos.<br />Your product photos feel like</Kicker>
                    <motion.p {...rise(0.4)} className="brand relative mt-3 leading-[.8]" style={{ fontSize: `min(${Math.round(205 / (r.today.length + 0.6))}cqw, 168px)` }}><span className="shimmer">{r.today}</span><span className="dot">.</span></motion.p>
                    <motion.p {...rise(0.7)} className="relative mt-4 font-serif text-[28px] italic leading-tight text-cream">{FEELING_LINE[r.today]}</motion.p>
                    <motion.div {...rise(0.9)} className="relative mt-auto flex justify-center"><EmotionMap scores={r.scores} want={want} size={270} /></motion.div>
                    <motion.p {...rise(1.1)} className="relative mt-2 text-center text-[13px] text-cream-2">Your emotion map. The glow is the feeling you asked for: {want.toLowerCase()}.</motion.p>
                </Pad>
            )
        },
        {
            label: 'Your palette', dark: false, bg: 'bg-cream text-night',
            body: (
                <Pad>
                    <Kicker>Your palette</Kicker>
                    <motion.p {...rise(0.2)} className="brand mt-2 text-[clamp(64px,19vw,104px)]">{r.mood.name}<span className="dot">.</span></motion.p>
                    <motion.p {...rise(0.35)} className="mt-2 text-[16px] text-ink-2">{r.mood.words.join(', ')}. Pooled from every colour in every photo.</motion.p>
                    <div className="mt-auto flex h-[46%] items-end gap-2">
                        {r.palette.map((c, j) => (
                            <motion.div key={c.hex} className="flex flex-1 flex-col items-center gap-2"
                                initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 + j * 0.12, duration: 0.9, ease: [0.19, 1, 0.22, 1] }}>
                                <div className="w-full rounded-t-full border border-night/10" style={{ background: c.hex, height: `${120 + Math.round(c.share * 420)}px`, maxHeight: '38svh' }} />
                                <span className="text-[12px] uppercase tabular-nums text-ink-2">{c.hex}</span>
                            </motion.div>
                        ))}
                    </div>
                </Pad>
            )
        },
        {
            label: 'Your strongest photos', dark: true, bg: 'bg-night',
            body: (
                <Pad>
                    <Rings className="pointer-events-none absolute -left-32 bottom-[-120px] h-[420px] w-[420px] opacity-30" n={6} />
                    <Kicker className="text-cream">Your strongest photos</Kicker>
                    <motion.p {...rise(0.15)} className="mt-2 text-cream-2">Sharp, well lit, the product owning the frame, and closest to {want.toLowerCase()}.</motion.p>
                    <div className="mt-5 flex flex-1 flex-col gap-2">
                        {r.top.map((t, j) => (
                            <motion.figure key={t.i} className="relative flex min-h-0 flex-1 overflow-hidden border border-line-dark bg-night-2"
                                initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + j * 0.18, duration: 0.8, ease: [0.19, 1, 0.22, 1] }}>
                                <img src={r.items[t.i].src} alt={`Strong photo ${j + 1}`} className="h-full w-[48%] object-cover" />
                                <figcaption className="flex flex-1 flex-col justify-between p-3">
                                    <span className="brand text-[64px] leading-none text-orange">{j + 1}</span>
                                    <span className="text-[13px] leading-snug text-cream">{t.why.join(' · ')}</span>
                                </figcaption>
                            </motion.figure>
                        ))}
                    </div>
                </Pad>
            )
        },
        {
            label: 'Consistency', dark: false, bg: 'bg-orange text-night',
            body: (
                <Pad>
                    <HalfMoon color="#1f0504" className="pointer-events-none absolute -bottom-px left-1/2 w-[120%] -translate-x-1/2 opacity-[.12]" />
                    <Kicker>Consistency</Kicker>
                    <motion.p {...rise(0.15)} className="brand mt-2 text-[clamp(52px,15vw,84px)]">{LEVEL_WORD[r.consLead.level]}<span className="text-cream">.</span></motion.p>
                    <div className="mt-6 flex flex-col gap-4">
                        {r.cons.map((c, j) => (
                            <motion.div key={c.key} {...rise(0.3 + j * 0.15)} className="flex items-center gap-4">
                                <svg viewBox="0 0 44 44" className="h-16 w-16 shrink-0 -rotate-90" aria-hidden="true">
                                    <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(31,5,4,.18)" strokeWidth="5" />
                                    <motion.circle cx="22" cy="22" r="18" fill="none" stroke="#1f0504" strokeWidth="5" strokeLinecap="round"
                                        initial={{ pathLength: 0 }} animate={{ pathLength: 0.3 + c.v * 0.7 }} transition={{ delay: 0.5 + j * 0.15, duration: 1.2, ease: [0.19, 1, 0.22, 1] }} />
                                </svg>
                                <div>
                                    <p className="brand text-[30px] leading-none">{c.key} <span className="font-sans text-[13px] normal-case tracking-normal opacity-70">{c.word}</span></p>
                                    <p className="mt-1 text-[14px] leading-snug">{c.line}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                    <motion.p {...rise(0.9)} className="mt-auto text-[14px] leading-snug">
                        {r.agg.dupes.length ? `${r.agg.dupes.length} ${r.agg.dupes.length === 1 ? 'pair' : 'pairs'} of near-twins: room for a fresh angle on those.` : 'Every photo is its own. No near-twins.'}
                    </motion.p>
                </Pad>
            )
        },
        {
            label: 'Where your product photos are heading', dark: true, bg: 'bg-night',
            body: (
                <Pad>
                    <Wave className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-90" color="#8f0f08" amp={12} />
                    <Wave className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full" color="#cc330a" amp={8} n={4} />
                    <Kicker className="text-cream">Where your product photos are heading</Kicker>
                    <motion.div {...rise(0.25)} className="brand mt-4 flex flex-wrap items-baseline gap-x-3 text-[clamp(56px,17vw,96px)] text-cream">
                        <span className="text-cream-3">{r.today}</span><span className="text-orange">→</span><span>{want}</span>
                    </motion.div>
                    <motion.p {...rise(0.45)} className="mt-4 text-[17px] leading-snug text-cream">
                        {same ? `You are already there. Your photos read as ${want.toLowerCase()}, so the move is more of it, more often.` : `Today your photos read as ${r.today.toLowerCase()}. ${r.bridge}`}
                    </motion.p>
                    <motion.div {...rise(0.6)} className="relative mt-auto mb-10 flex justify-center"><EmotionMap scores={r.target} want={want} size={240} /></motion.div>
                </Pad>
            )
        },
        {
            label: 'Three directions', dark: true, bg: 'bg-[linear-gradient(180deg,#1f0504_0%,#5e0a06_45%,#8f0f08_75%,#b02a0a_100%)]',
            body: (
                <Pad className="overflow-y-auto no-scrollbar">
                    <Kicker className="text-cream">Three directions from here</Kicker>
                    <div className="mt-4 flex flex-col gap-3">
                        {r.directions.map((d, j) => (
                            <motion.div key={d.key} {...rise(0.2 + j * 0.18)} className="border-t border-cream/30 pt-3">
                                <p className="brand flex items-baseline gap-3 text-[34px] leading-none text-cream"><span className="text-night">{d.key}</span>{d.title}</p>
                                <p className="mt-1 text-[14px] leading-snug text-cream">{d.line}</p>
                                <p className="mt-1 text-[13px] leading-snug text-cream"><span className="font-semibold text-orange-glow">Test: </span>{d.test}</p>
                            </motion.div>
                        ))}
                    </div>
                </Pad>
            )
        },
        {
            label: 'The loop we would build for you', dark: false, bg: 'bg-cream text-night',
            body: (
                <Pad>
                    <Rings color="#ff5b0f" className="pointer-events-none absolute -right-28 top-24 h-[300px] w-[300px] opacity-60 motion-safe:animate-[spin_50s_linear_infinite]" />
                    <Kicker>The loop we'd build for you</Kicker>
                    <div className="mt-6 flex flex-col gap-5">
                        {[
                            [r.loop.refresh, 'Hero SKUs in the loop', 'Takes on your heroes in your best look, tested against them.'],
                            [null, `A new drop ${r.loop.cadenceWord}`, 'Each one shot in its own world, on time.'],
                            [r.loop.tests, 'Takes tested a month', 'Each one against what you run today. Only a winner ships.']
                        ].map(([n, k, l], j) => (
                            <motion.div key={k} {...rise(0.2 + j * 0.15)}>
                                {n != null ? <p className="brand text-[88px] leading-[.85] text-orange-ink"><NumberTicker value={n} duration={1.6} /></p> : <Burst className="mb-1 h-16 w-16" />}
                                <p className="brand text-[30px] leading-none">{k}</p>
                                <p className="text-[14px] text-ink-2">{l}</p>
                            </motion.div>
                        ))}
                    </div>
                    <motion.p {...rise(0.8)} className="mt-auto text-[12px] text-ink-3">Our estimate, from your answers: about {r.loop.images.toLocaleString('en-US')} photos a month at five a SKU. Every SKU, test and win remembered in The Warehouse.</motion.p>
                </Pad>
            )
        },
        {
            label: 'Your next move', dark: true, bg: 'bg-night',
            body: (
                <Pad>
                    <div className="embers" />
                    <Sparkles count={22} />
                    <Kicker className="relative text-cream">That's your product page</Kicker>
                    <motion.p {...rise(0.25)} className="brand relative mt-2 text-[clamp(64px,19vw,110px)] text-cream">Let's build<br />the loop<span className="dot">.</span></motion.p>
                    <motion.p {...rise(0.4)} className="relative mt-3 text-[16px] text-cream-2">We make takes on your photos, test them against what you run today, and keep only what beats it.</motion.p>
                    <motion.div {...rise(0.55)} className="relative mt-auto grid gap-2">
                        <a href="/#/contact" className="story-btn min-h-[56px]">Say hi</a>
                        <a href="/loop" className="story-ghost min-h-[52px]">See how the loop works</a>
                        <div className="grid grid-cols-2 gap-2">
                            <button type="button" onClick={onSave} className="story-ghost min-h-[52px] !px-2 !text-[20px]">{saveState || 'Save my audit'}</button>
                            <button type="button" onClick={onCopy} className="story-ghost min-h-[52px] !px-2 !text-[20px]">{copyState || 'Copy summary'}</button>
                        </div>
                        <button type="button" onClick={onClose} className="mt-1 text-[13px] text-cream-3 underline-offset-4 hover:text-cream hover:underline">See it all on one page</button>
                    </motion.div>
                </Pad>
            )
        }
    ];
}
