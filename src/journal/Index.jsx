// The journal's front page: the heading, the emotion filter, the featured long read, then the list.
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup, useReducedMotion } from 'framer-motion';
import { POSTS, EMOTIONS } from './posts.js';
import { Glyph, EmotionBadge, EmberArt } from './Glyph.jsx';

const rise = [0.19, 1, 0.22, 1];

function Meta({ post, className = '' }) {
    return (
        <span className={`inline-flex items-center gap-3 text-[12px] font-medium uppercase tracking-[.14em] text-cream-3 ${className}`}>
            <span className="inline-flex items-center gap-1.5 text-orange"><Glyph emotion={post.emotion} className="h-3.5 w-3.5" />{post.emotion}</span>
            <span aria-hidden="true" className="h-px w-4 bg-line-dark" />
            <span>{post.readMinutes} min read</span>
        </span>
    );
}

function Filter({ value, onChange, counts }) {
    const list = ['All', ...EMOTIONS.filter((e) => counts[e])];
    return (
        <div className="j-noscroll -mx-[var(--edge)] overflow-x-auto px-[var(--edge)]">
            <LayoutGroup id="filter">
                <div className="flex w-max gap-2 pb-1" role="group" aria-label="Filter by emotion">
                    {list.map((e) => (
                        <button key={e} type="button" className="j-chip" aria-pressed={value === e} onClick={() => onChange(e)}>
                            {value === e && <motion.span layoutId="chip-on" className="absolute inset-0 -z-0 bg-orange" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                            <span className="relative z-10 inline-flex items-center gap-2">
                                {e === 'All' ? <span className="inline-block h-1.5 w-1.5 bg-current" aria-hidden="true" /> : <Glyph emotion={e} className="h-3.5 w-3.5" />}
                                {e}
                                <span className={value === e ? 'text-night/60' : 'text-cream-3'}>{e === 'All' ? POSTS.length : counts[e]}</span>
                            </span>
                        </button>
                    ))}
                </div>
            </LayoutGroup>
        </div>
    );
}

function Featured({ post }) {
    return (
        <motion.a
            layout
            key={post.slug}
            href={`#/${post.slug}`}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: rise }}
            className="group relative block min-h-[78svh] overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-orange md:min-h-[86vh]"
        >
            <div className="j-shade absolute inset-0">
                {post.cover
                    ? <img src={post.cover} alt="" className="j-kb h-full w-full object-cover" />
                    : <EmberArt emotion={post.emotion} className="h-full w-full" />}
            </div>
            <div className="wrap relative flex min-h-[78svh] flex-col justify-end pb-8 pt-24 md:min-h-[86vh] md:pb-14">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="brand text-[20px] text-cream">Featured read</span>
                    <EmotionBadge emotion={post.emotion} className="bg-night/40 backdrop-blur" />
                    <span className="text-[12px] font-medium uppercase tracking-[.14em] text-cream-2">{post.readMinutes} min read</span>
                </div>
                <h2 className="brand mt-4 max-w-[14ch] text-[clamp(52px,10vw,148px)] text-cream transition-colors duration-500 group-hover:text-orange">{post.title}</h2>
                {post.dek && <p className="mt-4 max-w-[46ch] font-serif text-[22px] italic leading-snug text-cream md:text-[28px]">{post.dek}</p>}
                <span className="brand mt-6 inline-flex items-center gap-3 text-[24px] text-orange">
                    Read it <span aria-hidden="true" className="transition-transform duration-500 ease-rise group-hover:translate-x-2">→</span>
                </span>
            </div>
        </motion.a>
    );
}

// Codrops-style hover image reveal: the hovered row's cover follows the pointer, lagging, tilting
// with its speed, and opens from the middle out.
function useReveal(enabled) {
    const box = useRef(null);
    const state = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0, seen: false });
    const [active, setActive] = useState(null);
    useEffect(() => {
        if (!enabled) return;
        const s = state.current;
        const move = (e) => {
            s.tx = e.clientX; s.ty = e.clientY;
            if (!s.seen) { s.x = s.tx; s.y = s.ty; s.seen = true; }
        };
        const tick = () => {
            const el = box.current;
            if (el) {
                const dx = s.tx - s.x;
                s.x += dx * 0.12; s.y += (s.ty - s.y) * 0.12;
                const rot = Math.max(-14, Math.min(14, dx * 0.06));
                el.style.transform = `translate3d(${s.x + 48}px, ${s.y - 190}px, 0) rotate(${rot}deg)`;
            }
            s.raf = requestAnimationFrame(tick);
        };
        window.addEventListener('pointermove', move, { passive: true });
        s.raf = requestAnimationFrame(tick);
        return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(s.raf); };
    }, [enabled]);
    return { box, active, setActive };
}

function Reveal({ posts, reveal }) {
    return (
        <div ref={reveal.box} className={`j-reveal ${reveal.active ? 'is-on' : ''}`} aria-hidden="true">
            <div className="j-reveal-inner">
                {posts.map((p) => (
                    <div key={p.slug} className={`j-reveal-layer ${reveal.active === p.slug ? 'is-on' : ''}`}>
                        {p.cover ? <img src={p.cover} alt="" /> : <EmberArt emotion={p.emotion} className="h-full w-full" />}
                    </div>
                ))}
            </div>
        </div>
    );
}

function useDesktopHover() {
    const q = '(hover: hover) and (pointer: fine) and (min-width: 1024px)';
    const [on, setOn] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
    useEffect(() => {
        const m = matchMedia(q);
        const f = () => setOn(m.matches);
        m.addEventListener('change', f);
        return () => m.removeEventListener('change', f);
    }, []);
    return on;
}

export function Index() {
    const [filter, setFilter] = useState('All');
    const reduce = useReducedMotion();
    const desktop = useDesktopHover();
    const reveal = useReveal(desktop);
    const counts = useMemo(() => POSTS.reduce((m, p) => ({ ...m, [p.emotion]: (m[p.emotion] || 0) + 1 }), {}), []);
    const shown = filter === 'All' ? POSTS : POSTS.filter((p) => p.emotion === filter);
    const [featured, ...rest] = shown;

    return (
        <>
            <section className="relative overflow-hidden">
                <div className="j-embers-top" />
                <div className="wrap relative pb-8 pt-6 md:pb-12 md:pt-10">
                    <motion.h1
                        className="brand text-[clamp(112px,30vw,420px)] leading-[.8] text-cream"
                        initial={reduce ? false : { opacity: 0, y: 40, filter: 'blur(12px)' }}
                        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                        transition={{ duration: 1.2, ease: rise }}
                    >
                        Journal<span className="dot">.</span>
                    </motion.h1>
                    <motion.p
                        className="mt-3 max-w-[22ch] font-serif text-[clamp(28px,4.4vw,56px)] italic leading-[1.02] text-cream-2 md:mt-5"
                        initial={reduce ? false : { opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1.2, delay: 0.25, ease: rise }}
                    >
                        Long reads on brands as visual-first media
                    </motion.p>
                    <div className="mt-8 md:mt-12"><Filter value={filter} onChange={setFilter} counts={counts} /></div>
                </div>
            </section>

            {POSTS.length === 0 && (
                <section className="wrap py-[var(--gap)]">
                    <p className="font-serif text-[28px] italic text-cream-2">The first long reads are on their way.</p>
                </section>
            )}

            <AnimatePresence mode="wait" initial={false}>
                {featured && <Featured key={featured.slug} post={featured} />}
            </AnimatePresence>

            {rest.length > 0 && (
                <section className="wrap relative pb-[var(--gap)] pt-[var(--gap)]" onPointerLeave={() => reveal.setActive(null)}>
                    <h2 className="h-section mb-5 md:mb-8">{filter === 'All' ? 'Every read' : `More on ${filter.toLowerCase()}`}<span className="dot">.</span></h2>
                    <motion.ol layout className="flex flex-col gap-3 md:gap-0 md:border-t md:border-line-dark">
                        <AnimatePresence mode="popLayout" initial={false}>
                            {rest.map((p, i) => (
                                <motion.li
                                    key={p.slug} layout
                                    initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
                                    transition={{ duration: 0.55, ease: rise, delay: reduce ? 0 : Math.min(i, 8) * 0.04 }}
                                >
                                    <a
                                        href={`#/${p.slug}`}
                                        className="j-row group grid grid-cols-[96px_1fr] border border-line-dark md:grid-cols-[72px_1fr_220px_120px_40px] md:items-center md:gap-6 md:border-0 md:border-b md:py-7"
                                        onPointerEnter={() => desktop && reveal.setActive(p.slug)}
                                        onFocus={() => desktop && reveal.setActive(null)}
                                    >
                                        <div className="relative h-full min-h-[128px] overflow-hidden md:hidden">
                                            {p.cover ? <img src={p.cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <EmberArt emotion={p.emotion} className="absolute inset-0" />}
                                        </div>
                                        <span className="hidden font-sans text-[13px] text-cream-3 md:block" style={{ fontFeatureSettings: '"tnum"' }}>{String(i + 2).padStart(2, '0')}</span>
                                        <div className="flex flex-col justify-between gap-3 p-4 md:p-0">
                                            <div>
                                                <h3 className="j-row-title brand text-[30px] text-cream md:text-[clamp(40px,4vw,64px)]">{p.title}</h3>
                                                {p.dek && <p className="mt-2 line-clamp-2 font-serif text-[17px] italic leading-snug text-cream-2 md:max-w-[52ch] md:text-[20px]">{p.dek}</p>}
                                            </div>
                                            <Meta post={p} className="md:hidden" />
                                        </div>
                                        <span className="hidden items-center gap-2 text-[12px] font-medium uppercase tracking-[.14em] text-orange md:inline-flex"><Glyph emotion={p.emotion} className="h-4 w-4" />{p.emotion}</span>
                                        <span className="hidden text-[12px] font-medium uppercase tracking-[.14em] text-cream-3 md:block">{p.readMinutes} min</span>
                                        <span aria-hidden="true" className="brand hidden text-[28px] text-cream-3 transition-colors group-hover:text-orange md:block">→</span>
                                    </a>
                                </motion.li>
                            ))}
                        </AnimatePresence>
                    </motion.ol>
                </section>
            )}
            {desktop && <Reveal posts={rest} reveal={reveal} />}
        </>
    );
}
