// /audit: a two-minute catalog read that runs entirely in the browser.
// Drop pictures → six taps → the canvas reads them → a story of the result → save or copy it.
import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shell } from '../shared/Shell.jsx';
import './audit.css';
import { Intro } from './Intro.jsx';
import { Quiz } from './Quiz.jsx';
import { Scan } from './Scan.jsx';
import { Story } from './Story.jsx';
import { hex } from './analyze.js';
import { emotionScores, topFeelings, paletteMood, rankPictures, consistencyLines, directions, loopSize, summaryText, RECIPE, FEELINGS, FEELING_LINE, LEVEL_WORD } from './profile.js';
import { savePNG } from './exportCard.js';
import { EmotionMap } from './ui.jsx';
import { Rise } from '../shared/Rise.jsx';

function buildResult(items, agg, answers) {
    const scores = emotionScores(agg);
    const today = topFeelings(scores)[0];
    const want = answers.feeling;
    const target = { ...scores };
    const wi = FEELINGS.indexOf(want);
    target[want] = 1;
    target[FEELINGS[(wi + 1) % 6]] = Math.max(target[FEELINGS[(wi + 1) % 6]], 0.7);
    target[FEELINGS[(wi + 5) % 6]] = Math.max(target[FEELINGS[(wi + 5) % 6]], 0.7);
    const cons = consistencyLines(agg);
    const leadV = Math.max(...cons.map((c) => c.v));
    const level = leadV > 0.78 ? 'signature' : leadV > 0.58 ? 'steady' : leadV > 0.38 ? 'free' : 'open';
    return {
        items, agg, answers, scores, today, target,
        mood: paletteMood(agg),
        palette: agg.palette.map((c) => ({ hex: hex(c.rgb), share: c.share })),
        top: rankPictures(items, want).slice(0, 3),
        cons, consLead: { level },
        bridge: `To bring in ${want.toLowerCase()}, lean into ${RECIPE[want].look}.`,
        directions: directions(agg, answers, today),
        loop: loopSize(answers)
    };
}

export default function App() {
    const [phase, setPhase] = useState('intro');
    const [images, setImages] = useState([]);
    const [answers, setAnswers] = useState({});
    const [result, setResult] = useState(null);
    const [saveState, setSaveState] = useState('');
    const [copyState, setCopyState] = useState('');

    useEffect(() => { window.scrollTo(0, 0); }, [phase]);

    const onSave = useCallback(async () => {
        setSaveState('Drawing…');
        try { const s = await savePNG(result); setSaveState(s === 'cancelled' ? '' : 'Saved ✓'); } catch { setSaveState('Try again'); }
        setTimeout(() => setSaveState(''), 2600);
    }, [result]);
    const onCopy = useCallback(async () => {
        const text = summaryText(result);
        try { await navigator.clipboard.writeText(text); setCopyState('Copied ✓'); } catch {
            const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); setCopyState('Copied ✓'); } catch { setCopyState('Select and copy'); }
            ta.remove();
        }
        setTimeout(() => setCopyState(''), 2600);
    }, [result]);

    const restart = () => { images.forEach((im) => im.local && URL.revokeObjectURL(im.src)); setImages([]); setAnswers({}); setResult(null); setPhase('intro'); };

    return (
        <Shell current="/audit" band={phase === 'quiz' || phase === 'scan' ? false : undefined}>
            <AnimatePresence mode="wait">
                <motion.div key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                    {phase === 'intro' && <Intro images={images} setImages={setImages} onStart={(imgs) => { setImages(imgs); setPhase('quiz'); }} />}
                    {phase === 'quiz' && <Quiz answers={answers} setAnswers={setAnswers} onBack={() => setPhase('intro')} onDone={(a) => { if (a) setAnswers(a); setPhase('scan'); }} />}
                    {phase === 'scan' && <Scan images={images} onDone={(items, agg) => { setResult(buildResult(items, agg, answers)); setPhase('story'); }} />}
                    {(phase === 'story' || phase === 'summary') && result && (
                        <Summary r={result} onReplay={() => setPhase('story')} onRestart={restart} onSave={onSave} onCopy={onCopy} saveState={saveState} copyState={copyState} />
                    )}
                </motion.div>
            </AnimatePresence>
            {phase === 'story' && result && (
                <Story r={result} onClose={() => setPhase('summary')} onSave={onSave} onCopy={onCopy} saveState={saveState} copyState={copyState} />
            )}
        </Shell>
    );
}

// The whole result on one page, under the story: for desktop, for scrolling back, for screen readers.
function Summary({ r, onReplay, onRestart, onSave, onCopy, saveState, copyState }) {
    const want = r.answers.feeling;
    const level = (v) => LEVEL_WORD[v > 0.78 ? 'signature' : v > 0.58 ? 'steady' : v > 0.38 ? 'free' : 'open'];
    return (
        <div className="wrap relative pt-[clamp(32px,4vw,72px)]">
            <div className="intro">
                <Rise className="intro-h" now>
                    <p className="t-meta mb-3">Your catalog feels like</p>
                    <h1 className="hd-xl">{r.today}.</h1>
                </Rise>
                <Rise as="p" className="intro-p t-body" now i={1}>{FEELING_LINE[r.today]}</Rise>
            </div>

            <div className="mt-14 grid gap-3 md:grid-cols-2">
                <Rise className="card-fill flex flex-col items-center p-6">
                    <EmotionMap scores={r.scores} want={want} size={320} tone="light" />
                    <p className="t-meta mt-2 text-center">Your emotion map. The dot is where you want to be: {want.toLowerCase()}.</p>
                </Rise>
                <Rise i={1} className="card-fill flex flex-col p-6">
                    <span className="tag self-start">Palette</span>
                    <p className="hd-2 mt-6">{r.mood.name}</p>
                    <p className="t-body mt-1">{r.mood.words.join(', ')}</p>
                    <div className="mt-5 flex h-28 overflow-hidden rounded-[10px]">
                        {r.palette.map((c) => <div key={c.hex} className="au-swatch" style={{ background: c.hex, flexGrow: 0.4 + c.share * 3 }}><span className="au-hex">{c.hex}</span></div>)}
                    </div>
                    {/* on a phone the swatches are too narrow for their values at 12px: listed under the bar instead */}
                    <p className="au-hexes" aria-hidden="true">{r.palette.map((c) => <span key={c.hex}><i style={{ background: c.hex }} />{c.hex}</span>)}</p>
                    <div className="mt-6 grid gap-3">
                        {r.cons.map((c) => <p key={c.key} className="t-body"><span className="mr-2 text-ink">{c.key}</span>{level(c.v)}. {c.line}</p>)}
                    </div>
                </Rise>
            </div>

            <section className="section">
                <Rise as="h2" className="hd-2">Your strongest pictures</Rise>
                <div className="mt-8 grid grid-cols-3 gap-[clamp(8px,1.6vw,24px)]">
                    {r.top.map((t, j) => (
                        <Rise as="figure" key={t.i} i={j}>
                            <img src={r.items[t.i].src} alt={`Strong picture ${j + 1}`} className="aspect-[4/5] w-full rounded-[10px] bg-fill object-cover" />
                            <figcaption className="mt-3">
                                <span className="tag">{j + 1}</span>
                                <p className="t-meta mt-2">{t.why.join(' · ')}</p>
                            </figcaption>
                        </Rise>
                    ))}
                </div>
            </section>

            <section className="section">
                <div className="intro">
                    <Rise as="h2" className="intro-h hd-2">Three directions from here</Rise>
                    <Rise as="p" i={1} className="intro-p t-body">Accelerate what you're currently doing. Try something new. Launch something with a different look.</Rise>
                </div>
                <div className="mt-10 grid gap-x-[clamp(12px,1.6vw,24px)] gap-y-8 md:grid-cols-3">
                    {r.directions.map((d, j) => (
                        <Rise key={d.key} i={j} className="hair-t pt-5">
                            <span className="tag">{d.key}</span>
                            <p className="t-card mt-4">{d.title}</p>
                            <p className="t-body mt-1">{d.line}</p>
                            <p className="au-test mt-3"><span className="text-ink">Test: </span>{d.test}</p>
                        </Rise>
                    ))}
                </div>
            </section>

            <section className="section">
                <Rise as="h2" className="hd-2">The loop we'd build for you</Rise>
                <div className="mt-8 grid grid-cols-1 gap-[6px] sm:grid-cols-3">
                    {[[r.loop.refresh.toLocaleString('en-US'), 'hero SKUs, each with variations tested against it'], ['1', `new drop ${r.loop.cadenceWord}, each in its own world`], [r.loop.tests, 'variations tested a month against your control']].map(([n, l], j) => (
                        <Rise key={l} i={j} className="card-fill p-6">
                            <p className="text-[clamp(44px,5vw,72px)] font-light leading-none tracking-[-0.035em] text-ink">{n}</p>
                            <p className="t-body mt-3">{l}</p>
                        </Rise>
                    ))}
                </div>
                <p className="t-meta mt-3">Our estimate, from your answers.</p>
            </section>

            <section className="section">
                <div className="intro">
                    <Rise className="intro-p">
                        <p className="t-meta">Read in your browser. Your pictures never left your device.</p>
                        <div className="mt-4 flex flex-col items-start gap-2">
                            <button type="button" onClick={onReplay} className="cta">↳ Play the story again</button>
                            <button type="button" onClick={onRestart} className="cta">↳ Read another set of pictures</button>
                        </div>
                    </Rise>
                    <div className="intro-h">
                        <Rise as="h2" className="hd-xl">Let's build the loop.</Rise>
                        <Rise i={1} className="mt-8 flex flex-wrap gap-2">
                            <a href="/#/contact" className="btn">Get in touch</a>
                            <a href="/loop" className="btn-ghost">See how the CRO loop works</a>
                            <button type="button" onClick={onSave} className="btn-ghost">{saveState || 'Save my audit'}</button>
                            <button type="button" onClick={onCopy} className="btn-ghost">{copyState || 'Copy summary'}</button>
                        </Rise>
                    </div>
                </div>
            </section>
        </div>
    );
}
