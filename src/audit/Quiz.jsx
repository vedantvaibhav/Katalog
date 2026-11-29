// Step 2: six quick taps, one a screen. Tap to answer and move on; swipe or arrow keys to go back and forth.
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { QUESTIONS } from './profile.js';

export function Quiz({ answers, setAnswers, onDone, onBack }) {
    const [i, setI] = useState(0);
    const [dir, setDir] = useState(1);
    const reduce = useReducedMotion();
    const q = QUESTIONS[i];
    const head = useRef(null);

    useEffect(() => { head.current?.focus({ preventScroll: true }); }, [i]);

    const go = (n) => {
        if (n < 0) return onBack();
        if (n >= QUESTIONS.length) return onDone();
        setDir(n > i ? 1 : -1); setI(n);
    };
    const pick = (opt) => {
        const next = { ...answers, [q.key]: opt };
        setAnswers(next);
        setTimeout(() => (i === QUESTIONS.length - 1 ? onDone(next) : go(i + 1)), reduce ? 60 : 260);
    };
    useEffect(() => {
        const k = (e) => {
            if (e.target.closest?.('input,textarea')) return;
            if (e.key === 'ArrowRight' && answers[q.key]) go(i + 1);
            if (e.key === 'ArrowLeft') go(i - 1);
            const n = parseInt(e.key, 10);
            if (n >= 1 && n <= q.options.length) pick(q.options[n - 1]);
        };
        window.addEventListener('keydown', k);
        return () => window.removeEventListener('keydown', k);
    });

    return (
        <section className="wrap relative flex min-h-[calc(100svh-72px)] flex-col pb-8 pt-2" aria-label="Six questions">
            <div className="flex gap-1" aria-hidden="true">
                {QUESTIONS.map((x, j) => (
                    <span key={x.key} className="h-[3px] flex-1 overflow-hidden bg-cream/15">
                        <motion.span className="block h-full bg-orange" initial={false} animate={{ scaleX: j < i || answers[x.key] ? 1 : j === i ? 0.35 : 0 }} style={{ transformOrigin: 'left' }} transition={{ duration: 0.5 }} />
                    </span>
                ))}
            </div>
            <div className="mt-4 flex items-center justify-between text-cream-3">
                <button type="button" onClick={() => go(i - 1)} className="brand min-h-[44px] pr-4 text-[22px] hover:text-orange">← Back</button>
                <span className="tabular-nums" aria-live="polite">{i + 1} / {QUESTIONS.length}</span>
            </div>

            <div className="relative mt-2 flex-1 overflow-hidden">
                <AnimatePresence mode="popLayout" custom={dir} initial={false}>
                    <motion.div
                        key={q.key} custom={dir}
                        initial={reduce ? { opacity: 0 } : { x: dir * 60, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={reduce ? { opacity: 0 } : { x: dir * -60, opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
                        drag={reduce ? false : 'x'} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
                        onDragEnd={(_, info) => { if (info.offset.x < -70 && answers[q.key]) go(i + 1); else if (info.offset.x > 70) go(i - 1); }}
                        className="flex h-full flex-col"
                    >
                        <h2 ref={head} tabIndex={-1} className="brand mt-4 text-[clamp(52px,14vw,120px)] text-cream outline-none">
                            {q.q.replace(/\?$/, '')}<span className="dot">?</span>
                        </h2>
                        <div role="radiogroup" aria-label={q.q} className={`mt-8 grid gap-2 ${q.options.length > 4 ? 'grid-cols-2 md:grid-cols-3' : q.options.length === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-2 md:grid-cols-4'}`}>
                            {q.options.map((opt, n) => {
                                const on = answers[q.key] === opt;
                                return (
                                    <motion.button
                                        type="button" role="radio" aria-checked={on} key={opt} onClick={() => pick(opt)}
                                        whileTap={{ scale: 0.96 }}
                                        className={`group relative flex min-h-[84px] items-end justify-between overflow-hidden border p-4 text-left transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange md:min-h-[120px] ${on ? 'border-orange bg-orange text-night' : 'border-line-dark bg-night-2/60 text-cream hover:border-orange/70'}`}
                                    >
                                        <span className="brand text-[30px] md:text-[40px]">{opt}</span>
                                        <span className={`hidden text-[12px] tabular-nums md:inline ${on ? 'text-night/70' : 'text-cream-3'}`} aria-hidden="true">{n + 1}</span>
                                    </motion.button>
                                );
                            })}
                        </div>
                        <p className="mt-auto pt-6 text-[13px] text-cream-3">Tap to answer. Swipe or use the arrow keys to move between questions.</p>
                    </motion.div>
                </AnimatePresence>
            </div>
        </section>
    );
}
