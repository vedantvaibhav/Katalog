// The loop simulator: an illustration of how a loop converges. Pick a product type and an
// outcome; 48 variants are scored, the weakest dissolve, the strongest spawn new variants, and
// after six generations the loop says what it learned. The scoring is made up for the
// illustration (a seeded preference per product type and outcome), not client data.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, useInView, useReducedMotion } from 'framer-motion';
import { crop, FRAME_ZOOM, OUTCOMES, TYPES } from './data.js';
import { child, fitness, lesson, pick, preferences, rng, variant } from './sim.js';
import { Split, Tile } from './fx.jsx';

const POP = 48, KEEP = 24, ELITE = 12, GENS = 6;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function Chart({ history }) {
    const W = 300, H = 120, x = (i) => 18 + (i / GENS) * (W - 30), y = (v) => H - 14 - (v / 100) * (H - 26);
    const seg = (key, color, dash) => history.slice(1).map((h, i) => (
        <motion.line key={`${key}${i}`} x1={x(i)} y1={y(history[i][key])} x2={x(i + 1)} y2={y(h[key])} stroke={color} strokeWidth={key === 'best' ? 2 : 1.25} strokeDasharray={dash}
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }} />
    ));
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={history.length ? `Convergence: best fit ${history.at(-1).best}, average ${history.at(-1).mean}, after ${history.length - 1} generations` : 'Convergence chart, empty until the loop runs'}>
            {[0, 50, 100].map((v) => <g key={v}><line x1="18" x2={W - 12} y1={y(v)} y2={y(v)} stroke="rgba(246,239,230,.08)" /><text x="0" y={y(v) + 3} fontSize="8" fill="rgba(246,239,230,.4)" fontFamily="Geist">{v}</text></g>)}
            {Array.from({ length: GENS + 1 }, (_, i) => <text key={i} x={x(i)} y={H - 2} fontSize="8" textAnchor="middle" fill="rgba(246,239,230,.4)" fontFamily="Geist">{i}</text>)}
            {seg('mean', 'rgba(246,239,230,.6)', '3 3')}
            {seg('best', '#ff5b0f')}
            {history.map((h, i) => <motion.circle key={i} cx={x(i)} cy={y(h.best)} r="2.6" fill="#ff5b0f" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5 }} />)}
        </svg>
    );
}

function Chips({ label, options, value, onChange }) {
    return (
        <div role="radiogroup" aria-label={label}>
            <p className="mb-2 text-[12px] text-cream-3">{label}</p>
            <div className="flex flex-wrap gap-[6px]">
                {options.map(([k, l]) => (
                    <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
                        className={`brand border px-3 pb-[5px] pt-[7px] text-[18px] transition-colors ${value === k ? 'border-orange bg-orange text-night' : 'border-line-dark text-cream-2 hover:border-orange hover:text-orange'}`}>{l}</button>
                ))}
            </div>
        </div>
    );
}

export function Simulator({ goal }) {
    const reduce = useReducedMotion();
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, amount: 0.35 });
    const [type, setType] = useState('apparel');
    const [outcome, setOutcome] = useState(goal < 0.5 ? 'sales' : 'eyeballs');
    const touched = useRef(false);
    const [pop, setPop] = useState(() => { const r = rng('seed'); return Array.from({ length: POP }, () => variant('apparel', r)); });
    const [ranks, setRanks] = useState(null); // id -> 'win' | 'keep' | 'lose'
    const [gen, setGen] = useState(0);
    const [running, setRunning] = useState(false);
    const [history, setHistory] = useState([]);
    const [line, setLine] = useState('');
    const [focus, setFocus] = useState(null);
    const token = useRef(0);

    // the goal dial sets the outcome until the visitor picks one here
    useEffect(() => { if (!touched.current) setOutcome(goal < 0.5 ? 'sales' : 'eyeballs'); }, [goal]);

    const reset = useCallback((t, o) => {
        token.current++;
        const r = rng(`${t}:${o}:start`);
        setPop(Array.from({ length: POP }, () => variant(t, r)));
        setRanks(null); setGen(0); setHistory([]); setLine(''); setRunning(false);
    }, []);

    const run = useCallback(async () => {
        const my = ++token.current;
        setRunning(true); setLine(''); setGen(0); setRanks(null);
        const pref = preferences(type, outcome);
        const r = rng(`${type}:${outcome}:run:${Date.now()}`);
        let cur = Array.from({ length: POP }, () => variant(type, r));
        setPop(cur); setHistory([]);
        const hist = [];
        const T = reduce ? 0.35 : 1;
        await sleep(500 * T);
        for (let g = 0; g <= GENS; g++) {
            if (token.current !== my) return;
            cur = cur.map((v) => ({ ...v, score: fitness(v, pref, r, g) }));
            const sorted = [...cur].sort((a, b) => b.score - a.score);
            const rk = {}; sorted.forEach((v, i) => { rk[v.id] = i < ELITE ? 'win' : i < KEEP || g === GENS ? 'keep' : 'lose'; });
            const best = sorted[0].score, mean = Math.round(cur.reduce((s, v) => s + v.score, 0) / POP);
            hist.push({ best, mean });
            setPop(cur); setRanks(rk); setGen(g); setHistory([...hist]);
            const top = sorted.slice(0, ELITE);
            setLine(g < GENS ? `Generation ${g}: ${lesson(type, outcome, top).replace(' wins for this', ' leads for this')}` : lesson(type, outcome, top));
            await sleep(1300 * T);
            if (g === GENS || token.current !== my) break;
            // the weakest half dissolves; the strongest spawn its replacements, in place
            const elite = sorted.slice(0, ELITE), keep = sorted.slice(0, KEEP);
            cur = cur.map((v) => rk[v.id] === 'lose' ? child(type, r, pick(r, elite), pick(r, keep)) : { ...v, score: null });
            setRanks(null); setPop(cur);
            await sleep(900 * T);
        }
        if (token.current === my) setRunning(false);
    }, [type, outcome, reduce]);

    useEffect(() => { if (inView && !reduce) run(); /* once, on first sight */ }, [inView]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => { token.current++; }, []);

    useEffect(() => {
        if (!focus) return;
        window.__lenis?.stop();
        const k = (e) => e.key === 'Escape' && setFocus(null);
        addEventListener('keydown', k);
        return () => { removeEventListener('keydown', k); window.__lenis?.start(); };
    }, [focus]);

    const S = TYPES[type].sources;
    const look = (v) => { const c = S[v.src]; return crop(c.key, c.cx + (v.shift - 0.5) * c.wf * 0.3, c.cy, c.wf, FRAME_ZOOM[v.frame]); };
    const focused = focus && pop.find((v) => v.id === focus);
    const outcomeObj = OUTCOMES.find((o) => o.key === outcome);

    return (
        <section ref={ref} id="simulator" className="wrap relative py-[var(--gap)]" aria-labelledby="sim-h">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 id="sim-h" className="h-page"><Split text="Run a loop" /><span className="dot">.</span></h2>
                <p className="border border-orange/50 px-3 py-1 text-[12px] text-orange">An illustration, not client data</p>
            </div>
            <p className="mt-4 max-w-[52ch] font-serif text-[20px] italic leading-tight text-cream-2 md:text-[26px]">Pick what you sell and what you want from it. Watch forty-eight variants compete, the weak dissolve, the strong breed, and the loop settle on what works.</p>

            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)] lg:gap-10">
                <div className="order-2 lg:order-1">
                    <LayoutGroup>
                        <div className="hairgrid grid-cols-6 md:grid-cols-8" aria-label="Forty-eight image variants">
                            {pop.map((v, i) => {
                                const rk = ranks?.[v.id];
                                return (
                                    <div key={i} className="relative aspect-[4/5] overflow-hidden">
                                        <AnimatePresence initial={false}>
                                            <motion.button key={v.id} type="button" layoutId={`v${v.id}`} onClick={() => setFocus(v.id)}
                                                aria-label={`Variant ${i + 1}: ${v.light} light, ${S[v.src].subject}, ${S[v.src].setting}, ${v.frame.toLowerCase()} framing${v.score != null ? `, fit ${v.score}` : ''}`}
                                                className="absolute inset-0 block outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-orange"
                                                initial={{ opacity: 0, scale: 0.6, filter: 'blur(12px) brightness(2)' }}
                                                animate={{ opacity: rk === 'lose' ? 0.32 : 1, scale: 1, filter: rk === 'lose' ? 'blur(0px) brightness(.6) grayscale(.7)' : 'blur(0px) brightness(1) grayscale(0)' }}
                                                exit={{ opacity: 0, scale: 1.15, filter: 'blur(14px) brightness(2.4)' }}
                                                transition={{ duration: reduce ? 0 : 0.7, ease: [0.19, 1, 0.22, 1], delay: reduce ? 0 : (i % 8) * 0.025 }}>
                                                <Tile crop={look(v)} light={v.light} mirror={v.mirror} strength={0.35 + v.grade * 1.1} className="absolute inset-0" />
                                                {rk === 'win' && <span className="absolute inset-0 border border-orange shadow-[inset_0_0_18px_rgba(255,91,15,.55)]" />}
                                                {v.score != null && <span className={`absolute bottom-0 left-0 px-1 text-[10px] tabular-nums leading-[14px] ${rk === 'win' ? 'bg-orange text-night' : 'bg-night/75 text-cream-2'}`}>{v.score}</span>}
                                            </motion.button>
                                        </AnimatePresence>
                                    </div>
                                );
                            })}
                        </div>
                        <AnimatePresence>
                            {focused && (
                                <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-night/85 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFocus(null)} role="dialog" aria-modal="true" aria-label="Variant, full screen">
                                    <div className="flex max-h-full w-full max-w-[980px] flex-col gap-4 md:flex-row md:items-end" onClick={(e) => e.stopPropagation()}>
                                        <motion.div layoutId={`v${focused.id}`} className="relative mx-auto aspect-[4/5] h-[min(64svh,720px)] max-w-full shrink-0" transition={{ type: 'spring', stiffness: 220, damping: 28 }}>
                                            <Tile crop={look(focused)} light={focused.light} mirror={focused.mirror} strength={0.35 + focused.grade * 1.1} className="absolute inset-0" />
                                        </motion.div>
                                        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="md:pb-2">
                                            <p className="text-[12px] text-cream-3">Variant genes</p>
                                            <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[14px]">
                                                {[['Light', focused.light], ['Subject', S[focused.src].subject], ['Setting', S[focused.src].setting], ['Framing', focused.frame], ['Mirrored', focused.mirror ? 'Yes' : 'No'], ['Fit to goal', focused.score ?? 'Not scored yet']].map(([k, val]) => (
                                                    <div key={k} className="contents"><dt className="text-cream-3">{k}</dt><dd className="text-cream">{String(val)}</dd></div>
                                                ))}
                                            </dl>
                                            <button type="button" onClick={() => setFocus(null)} className="btn-ghost mt-5" autoFocus>Back to the loop</button>
                                        </motion.div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </LayoutGroup>
                    <p className="mt-3 text-[12px] text-cream-3">Tap any variant to look closer. Pictures are cut from our case studies; the scores are invented for this illustration.</p>
                </div>

                <div className="order-1 flex flex-col gap-5 lg:order-2">
                    <Chips label="What you sell" value={type} options={Object.entries(TYPES).map(([k, t]) => [k, t.label])} onChange={(k) => { setType(k); reset(k, outcome); }} />
                    <Chips label="What you want" value={outcome} options={OUTCOMES.map((o) => [o.key, o.label])} onChange={(k) => { touched.current = true; setOutcome(k); reset(type, k); }} />
                    <div className="flex items-center gap-4">
                        <button type="button" className="btn" onClick={run} disabled={running}>{running ? `Generation ${gen} of ${GENS}` : history.length ? 'Run it again' : 'Run the loop'}</button>
                        {running && <span className="relative flex h-3 w-3"><span className="absolute inset-0 animate-ping rounded-full bg-orange/60" /><span className="relative h-3 w-3 rounded-full bg-orange" /></span>}
                    </div>
                    <div className="border border-line-dark p-4">
                        <div className="mb-2 flex items-center justify-between text-[12px] text-cream-3">
                            <span>Fit to goal, by generation</span>
                            <span className="flex items-center gap-3"><span className="flex items-center gap-1"><i className="inline-block h-[2px] w-3 bg-orange" />Best</span><span className="flex items-center gap-1"><i className="inline-block h-px w-3 border-t border-dashed border-cream-2" />Average</span></span>
                        </div>
                        <Chart history={history} />
                    </div>
                    <div className="min-h-[88px]" aria-live="polite">
                        <p className="text-[12px] text-cream-3">{gen === GENS && !running ? 'What the loop learned' : 'What the loop is learning'} <span className="text-cream-3">· {outcomeObj.metric}</span></p>
                        <AnimatePresence mode="wait">
                            <motion.p key={line} initial={{ opacity: 0, y: 6, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0 }}
                                className={`mt-1 leading-tight ${gen === GENS && !running ? 'font-serif text-[26px] italic text-cream md:text-[30px]' : 'text-[15px] text-cream-2'}`}>
                                {line || 'Press run. Six generations, a few seconds each.'}
                            </motion.p>
                        </AnimatePresence>
                        {gen === GENS && !running && <p className="mt-2 text-[13px] text-cream-3">In a real loop, that finding goes into The Warehouse and the next brief starts from it.</p>}
                    </div>
                </div>
            </div>
        </section>
    );
}
