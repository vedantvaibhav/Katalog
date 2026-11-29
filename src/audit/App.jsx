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
import { EmotionMap, Burst, Sparkles } from './ui.jsx';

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
        <Shell current="/audit">
            <AnimatePresence mode="wait">
                <motion.div key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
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
    return (
        <section className="wrap relative pb-[var(--gap)] pt-6">
            <Burst className="pointer-events-none absolute -right-16 top-0 h-56 w-56 opacity-[.12] md:h-96 md:w-96" />
            <p className="brand relative text-[26px] text-cream-2">Your catalog feels like</p>
            <h1 className="h-page relative"><span className="shimmer">{r.today}</span><span className="dot">.</span></h1>
            <p className="relative mt-3 font-serif text-[28px] italic text-cream">{FEELING_LINE[r.today]}</p>

            <div className="hairgrid relative mt-8 md:grid-cols-2">
                <div className="flex flex-col items-center p-5">
                    <EmotionMap scores={r.scores} want={want} size={320} />
                    <p className="mt-2 text-center text-[13px] text-cream-3">Your emotion map. The glow is where you want to be: {want.toLowerCase()}.</p>
                </div>
                <div className="flex flex-col p-5">
                    <p className="h-section">{r.mood.name}<span className="dot">.</span></p>
                    <p className="mt-1 text-cream-2">{r.mood.words.join(', ')}</p>
                    <div className="mt-4 flex h-28 overflow-hidden border border-line-dark">
                        {r.palette.map((c) => <div key={c.hex} className="flex flex-1 items-end p-1 text-[10px] uppercase" style={{ background: c.hex, flexGrow: 0.4 + c.share * 3 }}><span className="bg-night/70 px-1 text-cream">{c.hex}</span></div>)}
                    </div>
                    <div className="mt-5 grid gap-3">
                        {r.cons.map((c) => <p key={c.key} className="text-[14px] text-cream-2"><span className="brand mr-2 text-[22px] text-cream">{c.key}</span>{LEVEL_WORD[c.v > 0.78 ? 'signature' : c.v > 0.58 ? 'steady' : c.v > 0.38 ? 'free' : 'open']}. {c.line}</p>)}
                    </div>
                </div>
            </div>

            <h2 className="h-section relative mt-[var(--gap)]">Your strongest pictures<span className="dot">.</span></h2>
            <div className="hairgrid mt-4 grid-cols-3">
                {r.top.map((t, j) => (
                    <figure key={t.i} className="relative">
                        <img src={r.items[t.i].src} alt={`Strong picture ${j + 1}`} className="aspect-[4/5] w-full object-cover" />
                        <figcaption className="p-2 text-[12px] text-cream-2 md:p-3 md:text-[14px]"><span className="brand mr-1 text-[22px] text-orange">{j + 1}</span>{t.why.join(' · ')}</figcaption>
                    </figure>
                ))}
            </div>

            <h2 className="h-section mt-[var(--gap)]">Three directions from here<span className="dot">.</span></h2>
            <p className="mt-2 text-cream-2">Accelerate what you're currently doing. Try something new. Launch something with a different look.</p>
            <div className="hairgrid mt-4 md:grid-cols-3">
                {r.directions.map((d) => (
                    <div key={d.key} className="p-5">
                        <p className="brand text-[36px] text-cream"><span className="mr-2 text-orange">{d.key}</span>{d.title}</p>
                        <p className="mt-1 text-cream">{d.line}</p>
                        <p className="mt-3 text-[14px] text-cream-2"><span className="font-semibold text-cream">Test: </span>{d.test}</p>
                    </div>
                ))}
            </div>

            <h2 className="h-section mt-[var(--gap)]">The loop we'd build for you<span className="dot">.</span></h2>
            <div className="hairgrid mt-4 grid-cols-1 sm:grid-cols-3">
                <div className="p-5"><p className="brand text-[64px] text-orange">{r.loop.refresh.toLocaleString('en-US')}</p><p className="text-cream-2">SKUs refreshed in your best look</p></div>
                <div className="p-5"><p className="brand text-[64px] text-orange">1</p><p className="text-cream-2">new drop {r.loop.cadenceWord}, each in its own world</p></div>
                <div className="p-5"><p className="brand text-[64px] text-orange">{r.loop.tests}</p><p className="text-cream-2">image tests a month, to find what converts</p></div>
            </div>
            <p className="mt-2 text-[12px] text-cream-3">Our estimate, from your answers.</p>

            <div className="beam relative mt-[var(--gap)] overflow-hidden border border-line-dark bg-night-2 p-6 md:p-10">
                <div className="embers" />
                <Sparkles count={18} />
                <p className="h-section relative">Let's build the loop<span className="dot">.</span></p>
                <div className="relative mt-5 flex flex-wrap gap-2">
                    <a href="/#/contact" className="btn min-h-[52px]">Get in touch</a>
                    <a href="/loop" className="btn-ghost min-h-[52px]">See how the loop works</a>
                    <button type="button" onClick={onSave} className="btn-ghost min-h-[52px]">{saveState || 'Save my audit'}</button>
                    <button type="button" onClick={onCopy} className="btn-ghost min-h-[52px]">{copyState || 'Copy summary'}</button>
                </div>
                <div className="relative mt-5 flex flex-wrap gap-5 text-[14px] text-cream-3">
                    <button type="button" onClick={onReplay} className="underline-offset-4 hover:text-cream hover:underline">Play the story again</button>
                    <button type="button" onClick={onRestart} className="underline-offset-4 hover:text-cream hover:underline">Read another set of pictures</button>
                </div>
                <p className="relative mt-4 text-[12px] text-cream-3">Read in your browser. Your pictures never left your device.</p>
            </div>
        </section>
    );
}
