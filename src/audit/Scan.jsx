// Step 3: the reading. A light sweeps each picture as the canvas reads it; counters and a terminal run alongside.
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { loadImage, analyzeImage, aggregate, hex } from './analyze.js';
import { NumberTicker } from './ui.jsx';

const VERBS = ['reading light', 'palette', 'framing', 'background', 'sharpness', 'fingerprint'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function Scan({ images, onDone }) {
    const reduce = useReducedMotion();
    const [cur, setCur] = useState(0);
    const [done, setDone] = useState([]);
    const [lines, setLines] = useState(['ktlg:~$ open ./catalog --local']);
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
                log(`ktlg:~$ ${VERBS.slice(0, 3).join('… ')}… [${String(i + 1).padStart(2, '0')}/${images.length}]`);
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
            log('ktlg:~$ weaving the emotion map…');
            const agg = aggregate(items);
            const left = (reduce ? 300 : 4800) - (performance.now() - t0);
            if (left > 0) await wait(left);
            log('ktlg:~$ done. your catalog is ready ✦');
            await wait(reduce ? 100 : 700);
            onDone(items, agg);
        })();
    }, []);

    return (
        <section className="wrap relative flex min-h-[calc(100svh-72px)] flex-col pb-8 pt-[clamp(40px,5vw,80px)]" aria-live="polite" aria-busy="true">
            <div className="intro">
                <p className="intro-h hd-xl">Reading your catalog<span className="animate-pulse">…</span></p>
                <p className="intro-p t-body">In your browser, picture by picture. Nothing is uploaded.</p>
            </div>

            <div className="relative mt-10 grid grid-cols-3 gap-[6px]">
                {[['Pictures', done.length, `/ ${images.length}`], ['Pixels read', pixels / 1e6, 'M'], ['Colours found', colours, '']].map(([k, v, s]) => (
                    <div key={k} className="card-fill px-4 py-4">
                        <p className="text-[28px] font-light leading-none tracking-[-0.03em] text-ink md:text-[44px]">
                            <NumberTicker value={v} duration={0.6} format={k === 'Pixels read' ? (x) => x.toFixed(1) : undefined} />
                            <span className="ml-1 text-[0.45em] text-quiet">{s}</span>
                        </p>
                        <p className="t-meta mt-2">{k}</p>
                    </div>
                ))}
            </div>

            <ul className="relative mt-[6px] grid grid-cols-4 gap-[6px] sm:grid-cols-6 md:grid-cols-10" aria-hidden="true">
                {images.map((im, i) => (
                    <li key={im.src} className="relative aspect-[4/5] overflow-hidden rounded-[6px] bg-fill">
                        <motion.img src={im.src} alt="" className="h-full w-full object-cover"
                            initial={{ opacity: 0.25, filter: 'grayscale(1)' }}
                            animate={done.includes(i) ? { opacity: 1, filter: 'grayscale(0)' } : i === cur ? { opacity: 0.8, filter: 'grayscale(.4)' } : {}}
                            transition={{ duration: 0.4 }} />
                        {i === cur && !done.includes(i) && <div className="sweep" />}
                        {i === cur && !done.includes(i) && <div className="pointer-events-none absolute inset-0 rounded-[6px] shadow-[inset_0_0_0_2px_#ff5b0f]" />}
                        <span className="au-sku absolute bottom-1 left-1 rounded-full bg-white/90 px-[5px] tabular-nums text-ink">SKU {String(i + 1).padStart(3, '0')}</span>
                    </li>
                ))}
            </ul>

            <div className="card-fill relative mt-[6px] min-h-[180px] flex-1 overflow-hidden p-4 mono-prompt text-[12px] leading-relaxed text-body md:text-[13px]">
                {lines.map((l, i) => (
                    <p key={i + l} className={`${l.startsWith('ktlg:') ? 'text-ink' : 'text-quiet'} ${i === lines.length - 1 ? 'caret' : ''} truncate`}>
                        {l.startsWith('ktlg:') ? <><span className="text-orange">ktlg</span>{l.slice(4)}</> : l}
                    </p>
                ))}
            </div>
        </section>
    );
}
