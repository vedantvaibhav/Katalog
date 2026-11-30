// Step 3: the reading. A light sweeps each picture as the canvas reads it; counters and a terminal run alongside.
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { loadImage, analyzeImage, aggregate, hex } from './analyze.js';
import { NumberTicker, Rings } from './ui.jsx';

const VERBS = ['reading light', 'palette', 'framing', 'background', 'sharpness', 'fingerprint'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function Scan({ images, onDone }) {
    const reduce = useReducedMotion();
    const [cur, setCur] = useState(0);
    const [done, setDone] = useState([]);
    const [lines, setLines] = useState(['catalog@ktlg:~$ open ./catalog --local']);
    const [pixels, setPixels] = useState(0);
    const [colours, setColours] = useState(0);
    const started = useRef(false);
    const log = (l) => setLines((ls) => [...ls.slice(-7), l]);

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        (async () => {
            const t0 = performance.now();
            const per = reduce ? 0 : Math.max(180, Math.min(520, 4200 / images.length));
            const items = [];
            for (let i = 0; i < images.length; i++) {
                setCur(i);
                log(`catalog@ktlg:~$ ${VERBS.slice(0, 3).join('… ')}… [${String(i + 1).padStart(2, '0')}/${images.length}]`);
                await wait(per * 0.4);
                try {
                    const img = await loadImage(images[i].src);
                    const r = analyzeImage(img, images[i].name);
                    r.src = images[i].src;
                    items.push(r);
                    setPixels((p) => p + r.w * r.h);
                    setColours((c) => c + r.palette.length);
                    log(`  ${r.w}×${r.h}  ${r.palette.slice(0, 3).map((p) => hex(p.rgb)).join(' ')}  ${VERBS[3 + (i % 3)]} ✓`);
                } catch {
                    log(`  picture ${i + 1} skipped: the browser could not open it`);
                }
                setDone((d) => [...d, i]);
                await wait(per * 0.6);
            }
            log('catalog@ktlg:~$ weaving the emotion map…');
            const agg = aggregate(items);
            const left = (reduce ? 300 : 4800) - (performance.now() - t0);
            if (left > 0) await wait(left);
            log('catalog@ktlg:~$ done. your catalog is ready ✦');
            await wait(reduce ? 100 : 700);
            onDone(items, agg);
        })();
    }, []);

    return (
        <section className="wrap relative flex min-h-[calc(100svh-72px)] flex-col pb-8 pt-4" aria-live="polite" aria-busy="true">
            <Rings className="pointer-events-none absolute left-1/2 top-24 h-[520px] w-[520px] -translate-x-1/2 opacity-[.10] motion-safe:animate-[spin_40s_linear_infinite]" n={7} />
            <p className="brand relative text-[clamp(48px,12vw,112px)]"><span className="shimmer">Reading your catalog</span><span className="dot">.</span></p>
            <p className="relative mt-2 text-cream-2">In your browser, picture by picture. Nothing is uploaded.</p>

            <div className="relative mt-6 grid grid-cols-3 gap-px border border-line-dark bg-line-dark">
                {[['Pictures', done.length, `/ ${images.length}`], ['Pixels read', pixels / 1e6, 'M'], ['Colours found', colours, '']].map(([k, v, s]) => (
                    <div key={k} className="bg-night px-3 py-3">
                        <p className="brand text-[34px] text-cream md:text-[52px]">
                            <NumberTicker value={v} duration={0.6} format={k === 'Pixels read' ? (x) => x.toFixed(1) : undefined} />
                            <span className="ml-1 text-[0.5em] text-cream-3">{s}</span>
                        </p>
                        <p className="text-[12px] text-cream-3">{k}</p>
                    </div>
                ))}
            </div>

            <ul className="relative mt-4 grid grid-cols-4 gap-1 sm:grid-cols-6 md:grid-cols-10" aria-hidden="true">
                {images.map((im, i) => (
                    <li key={im.src} className="relative aspect-[4/5] overflow-hidden bg-night-2">
                        <motion.img src={im.src} alt="" className="h-full w-full object-cover"
                            initial={{ opacity: 0.25, filter: 'grayscale(1) brightness(.6)' }}
                            animate={done.includes(i) ? { opacity: 1, filter: 'grayscale(0) brightness(1)' } : i === cur ? { opacity: 0.8, filter: 'grayscale(.4) brightness(.9)' } : {}}
                            transition={{ duration: 0.6 }} />
                        {i === cur && !done.includes(i) && <div className="sweep" />}
                        {i === cur && !done.includes(i) && <div className="pointer-events-none absolute inset-0 border border-orange" />}
                        <span className="absolute bottom-0 left-0 bg-night/80 px-1 text-[10px] tabular-nums text-cream-2">SKU {String(i + 1).padStart(3, '0')}</span>
                    </li>
                ))}
            </ul>

            <div className="relative mt-4 min-h-[180px] flex-1 overflow-hidden border border-line-dark bg-black/50 p-3 mono-prompt text-[12px] leading-relaxed text-cream-2 md:text-[13px]">
                {lines.map((l, i) => (
                    <p key={i + l} className={`${l.startsWith('catalog') ? 'text-cream' : 'text-cream-3'} ${i === lines.length - 1 ? 'caret' : ''} truncate`}>
                        {l.startsWith('catalog') ? <><span className="text-orange">catalog@ktlg</span>{l.slice(12)}</> : l}
                    </p>
                ))}
            </div>
        </section>
    );
}
