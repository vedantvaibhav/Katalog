// The design system page's own pieces: the section frame, the index, swatches, the copy buttons,
// the curve players and the type tester.
import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { SECTIONS, rulesMarkdown } from './data.js';

export async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; }
    catch {
        const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        let ok = false; try { ok = document.execCommand('copy'); } catch { /* nothing */ }
        ta.remove(); return ok;
    }
}

function useFlash() {
    const [on, setOn] = useState(false);
    const t = useRef(0);
    useEffect(() => () => clearTimeout(t.current), []);
    return [on, () => { setOn(true); clearTimeout(t.current); t.current = setTimeout(() => setOn(false), 1600); }];
}

export function CopyRules({ className = 'btn' }) {
    const [done, flash] = useFlash();
    return (
        <button type="button" className={className} onClick={async () => { if (await copyText(rulesMarkdown())) flash(); }}>
            <span aria-live="polite">{done ? 'Copied' : 'Copy the rules as Markdown'}</span>
        </button>
    );
}

export function Section({ id, n, title, lede, children }) {
    return (
        <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20 border-t border-line-dark pt-10 pb-[var(--gap)] lg:scroll-mt-8">
            <p className="mono-prompt mb-4 text-[13px] text-cream-3"><span className="text-orange">{n}</span> / {String(SECTIONS.length).padStart(2, '0')}</p>
            <h2 id={`${id}-h`} className="brand text-[clamp(52px,9vw,128px)] text-cream">{title}<span className="dot">.</span></h2>
            {lede && <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-cream-2">{lede}</p>}
            <div className="mt-8">{children}</div>
        </section>
    );
}

export function useActiveSection() {
    const [active, setActive] = useState(SECTIONS[0][0]);
    useEffect(() => {
        const els = SECTIONS.map(([id]) => document.getElementById(id)).filter(Boolean);
        const io = new IntersectionObserver((entries) => {
            const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
            if (vis[0]) setActive(vis[0].target.id);
        }, { rootMargin: '-20% 0px -70% 0px' });
        els.forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, []);
    return active;
}

export function SideIndex({ active }) {
    return (
        <nav aria-label="Design system sections" className="sticky top-8 hidden self-start pt-10 lg:block">
            <ol className="space-y-1">
                {SECTIONS.map(([id, label], i) => (
                    <li key={id}>
                        <a href={`#${id}`} aria-current={active === id ? 'true' : undefined}
                            className={`group flex items-baseline gap-3 py-1 transition-colors duration-300 ease-ease ${active === id ? 'text-cream' : 'text-cream-3 hover:text-cream-2'}`}>
                            <span className={`mono-prompt w-6 text-[12px] ${active === id ? 'text-orange' : ''}`}>{String(i + 1).padStart(2, '0')}</span>
                            <span className="brand text-[24px]">{label}</span>
                            {active === id && <motion.span layoutId="ds-tick" className="ml-auto h-px w-6 self-center bg-orange" />}
                        </a>
                    </li>
                ))}
            </ol>
            <div className="mt-8 border-t border-line-dark pt-6"><CopyRules className="btn-ghost w-full px-3 text-[18px]" /></div>
        </nav>
    );
}

export function ChipIndex({ active }) {
    const bar = useRef(null);
    useEffect(() => {
        const el = bar.current?.querySelector(`[data-id="${active}"]`);
        if (el && bar.current) bar.current.scrollTo({ left: el.offsetLeft - 16, behavior: 'smooth' });
    }, [active]);
    return (
        <nav aria-label="Design system sections" className="sticky top-0 z-30 -mx-[var(--edge)] border-b border-line-dark bg-night/85 backdrop-blur-xl lg:hidden">
            <ol ref={bar} className="flex gap-1 overflow-x-auto px-[var(--edge)] py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {SECTIONS.map(([id, label]) => (
                    <li key={id} className="shrink-0" data-id={id}>
                        <a href={`#${id}`} aria-current={active === id ? 'true' : undefined}
                            className={`brand flex min-h-[44px] items-center border px-3 pb-1 pt-1.5 text-[19px] transition-colors duration-300 ${active === id ? 'border-orange bg-orange text-night' : 'border-line-dark text-cream-2'}`}>{label}</a>
                    </li>
                ))}
            </ol>
        </nav>
    );
}

export function Swatch({ name, token, value, use, day = false }) {
    const [done, flash] = useFlash();
    const light = day ? true : false;
    return (
        <button type="button" onClick={async () => { if (await copyText(value)) flash(); }}
            className={`group flex min-w-0 flex-col text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange ${light ? 'bg-white text-ink' : 'bg-night text-cream'}`}
            aria-label={`${name}, ${value}. Copy`}>
            <span className="relative block h-24 w-full border-b" style={{ background: value, borderColor: light ? '#e4e2dc' : 'rgba(246,239,230,.12)' }}>
                <span className={`mono-prompt absolute bottom-2 right-2 px-1.5 py-0.5 text-[12px] opacity-0 transition-opacity group-hover:opacity-100 ${done ? 'opacity-100' : ''} ${light ? 'bg-ink text-white' : 'bg-cream text-night'}`} aria-live="polite">{done ? 'Copied' : 'Copy'}</span>
            </span>
            <span className="block p-3">
                <span className="brand block text-[22px]">{name}</span>
                <span className={`mono-prompt block truncate text-[12px] ${light ? 'text-ink-2' : 'text-cream-2'}`}>{token} · {value}</span>
                <span className={`mt-1 block text-[13px] leading-snug ${light ? 'text-ink-3' : 'text-cream-3'}`}>{use}</span>
            </span>
        </button>
    );
}

export function CodeLine({ code }) {
    const [done, flash] = useFlash();
    return (
        <div className="flex min-w-0 items-stretch border-t border-line-dark">
            <code className="mono-prompt min-w-0 flex-1 overflow-x-auto whitespace-nowrap px-4 py-3 text-[12px] text-cream-2 [scrollbar-width:thin]">{code}</code>
            <button type="button" onClick={async () => { if (await copyText(code)) flash(); }} className="brand min-h-[44px] shrink-0 border-l border-line-dark px-4 text-[17px] text-cream-3 transition-colors hover:text-orange focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-orange" aria-label={`Copy: ${code}`}>
                <span aria-live="polite">{done ? 'Copied' : 'Copy'}</span>
            </button>
        </div>
    );
}

export function CurveCard({ name, curve, dur, use }) {
    const controls = useAnimationControls();
    const reduced = useReducedMotion();
    const [x1, y1, x2, y2] = curve;
    const P = (x, y) => `${8 + x * 84} ${92 - y * 84}`;
    const play = async () => {
        controls.set({ left: '0%' });
        await controls.start({ left: 'calc(100% - 14px)', transition: { duration: reduced ? 0 : dur, ease: curve } });
    };
    return (
        <div className="flex min-w-0 flex-col bg-night p-[var(--pad)]">
            <div className="flex items-baseline justify-between gap-3">
                <p className="brand text-[32px] text-cream">--{name}</p>
                <p className="mono-prompt text-[12px] text-cream-3">{dur}s</p>
            </div>
            <svg viewBox="0 0 100 100" className="mt-3 aspect-square w-full max-w-[220px] self-center" aria-hidden="true">
                <path d="M8 92H92M8 92V8" stroke="rgba(246,239,230,.18)" strokeWidth=".6" fill="none" />
                <path d={`M${P(0, 0)} L${P(x1, y1)} M${P(1, 1)} L${P(x2, y2)}`} stroke="rgba(246,239,230,.3)" strokeWidth=".6" strokeDasharray="1.5 1.5" />
                <path d={`M${P(0, 0)} C${P(x1, y1)} ${P(x2, y2)} ${P(1, 1)}`} stroke="#ff5b0f" strokeWidth="1.6" fill="none" />
                <circle cx={8 + x1 * 84} cy={92 - y1 * 84} r="1.8" fill="#f6efe6" /><circle cx={8 + x2 * 84} cy={92 - y2 * 84} r="1.8" fill="#f6efe6" />
            </svg>
            <p className="mono-prompt mt-3 break-words text-[12px] text-cream-2">cubic-bezier({curve.join(', ')})</p>
            <p className="mt-1 text-[15px] text-cream-3">{use}</p>
            <div className="relative mt-4 h-[14px] border-y border-line-dark">
                <motion.span animate={controls} initial={{ left: '0%' }} className="absolute top-1/2 h-[14px] w-[14px] -translate-y-1/2 bg-orange shadow-[0_0_18px_rgba(255,91,15,.7)]" />
            </div>
            <button type="button" onClick={play} className="btn-ghost mt-4 py-2 text-[20px]">Play</button>
        </div>
    );
}

const FACES = [['display', 'Bebas Neue'], ['sans', 'Geist'], ['serif', 'Instrument Serif']];
export function TypeTester() {
    const [text, setText] = useState('We take your product.');
    const [face, setFace] = useState('display');
    const [size, setSize] = useState(72);
    const cls = face === 'display' ? 'brand' : face === 'serif' ? 'font-serif italic' : 'font-sans';
    return (
        <div className="border border-line-dark">
            <div className="flex flex-wrap items-center gap-px border-b border-line-dark bg-line-dark">
                {FACES.map(([k, l]) => (
                    <button key={k} type="button" onClick={() => setFace(k)} aria-pressed={face === k}
                        className={`brand min-h-[44px] flex-1 px-3 pb-2 pt-2.5 text-[19px] transition-colors ${face === k ? 'bg-orange text-night' : 'bg-night text-cream-2 hover:text-cream'}`}>{l}</button>
                ))}
            </div>
            <div className="min-h-[200px] overflow-hidden break-words p-[var(--pad)] text-cream" style={{ fontSize: size, lineHeight: face === 'display' ? 0.9 : 1.15 }}>
                <span className={cls}>{text || ' '}</span>{face === 'display' && <span className="brand dot">.</span>}
            </div>
            <div className="grid gap-px border-t border-line-dark bg-line-dark sm:grid-cols-[1fr_260px]">
                <label className="flex min-w-0 flex-col bg-night px-[var(--pad)] py-3">
                    <span className="text-[13px] text-cream-3">Your words</span>
                    <input value={text} onChange={(e) => setText(e.target.value)} className="mt-1 w-full bg-transparent text-[16px] text-cream outline-none placeholder:text-cream-3 focus:shadow-[inset_0_-2px_0_#ff5b0f]" />
                </label>
                <label className="flex flex-col bg-night px-[var(--pad)] py-3">
                    <span className="flex justify-between text-[13px] text-cream-3"><span>Size</span><span className="mono-prompt">{size}px</span></span>
                    <input type="range" min="13" max="200" value={size} onChange={(e) => setSize(+e.target.value)} className="mt-2 w-full accent-[#ff5b0f]" />
                </label>
            </div>
        </div>
    );
}
