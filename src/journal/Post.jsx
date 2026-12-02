// One long read, after Ramp's blog posts (the owner's reference, 2 Dec 2026), in KTLG's look. The top
// bar shows only "← Journal" (App.jsx passes `back` to the Shell). A soft-fill header band: the
// breadcrumb, the part and read time, the title and the dek on the left, the cover (or a garment)
// with its glass tag on the right. Then a sticky column on the left (Copy the link, In this
// article, a small audit card) beside the read (code blocks carry a Copy button, wired below), and
// the next part of the series as a card. Phones: the contents fold above the read, the card after it.
// The Shell's band follows.
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useSpring, useReducedMotion } from 'framer-motion';
import { nextPost, seriesSlug, DEFAULT_SERIES } from './posts.js';
import { EmberArt, Glyph } from './Glyph.jsx';
import { Rise, fade } from '../shared/Rise.jsx';

function useActiveSection(ids) {
    const [active, setActive] = useState(ids[0]);
    useEffect(() => {
        if (!ids.length) return;
        const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
        const onScroll = () => {
            let cur = ids[0];
            for (const el of els) if (el.getBoundingClientRect().top < window.innerHeight * 0.3) cur = el.id;
            setActive(cur);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, [ids.join('|')]);
    return active;
}

const goTo = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 32, behavior: reduce ? 'auto' : 'smooth' });
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
};

function TocList({ toc, active, onPick }) {
    return (
        <ol className="flex flex-col">
            {toc.map((t, i) => (
                <li key={t.id}>
                    <button
                        type="button"
                        onClick={() => { goTo(t.id); onPick?.(); }}
                        className={`j-toc-row flex w-full items-baseline gap-3 border-t border-hair py-2 text-left text-[14px] leading-snug transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange ${active === t.id ? 'text-ink' : 'text-quiet hover:text-ink'}`}
                        aria-current={active === t.id ? 'location' : undefined}
                    >
                        <span className="w-4 shrink-0 text-[12px] tabular-nums">{active === t.id ? <span className="inline-block h-[5px] w-[5px] rounded-full bg-orange align-middle" /> : String(i + 1).padStart(2, '0')}</span>
                        <span>{t.text}</span>
                    </button>
                </li>
            ))}
        </ol>
    );
}

function MobileToc({ toc, active }) {
    const [open, setOpen] = useState(false);
    if (!toc.length) return null;
    return (
        <div className="card-fill mb-10 lg:hidden">
            <button type="button" className="flex w-full items-center justify-between px-4 py-3" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                <span className="text-[15px] text-ink">In this article <span className="t-meta ml-1">{toc.length} parts</span></span>
                <span aria-hidden="true" className={`text-[20px] leading-none text-ink transition-transform duration-200 ${open ? 'rotate-45' : ''}`}>+</span>
            </button>
            <AnimatePresence initial={false}>
                {open && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.1, 1] }} className="overflow-hidden">
                        <div className="px-4 pb-4"><TocList toc={toc} active={active} onPick={() => setOpen(false)} /></div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
        const t = document.createElement('textarea');
        t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch { /* nothing more to try */ }
        t.remove();
        return ok;
    }
}

// "Copy the link": a small hairline pill (the sticky column on wide screens, the foot on phones).
function Share({ post }) {
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        await copyText(`${location.origin}/journal#/${post.slug}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
    };
    return (
        <button type="button" onClick={copy} className="j-share" aria-live="polite">
            <svg viewBox="0 0 24 24" className="h-[14px] w-[14px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></svg>
            {copied ? 'Link copied' : 'Copy the link'}
        </button>
    );
}

// The compact way in, on the soft fill: one line, one fact, the ink pill with its orange chip.
function AuditCard({ className = '' }) {
    return (
        <div className={`card-fill p-4 ${className}`}>
            <p className="text-[17px] leading-snug tracking-[-0.01em] text-ink">See what your pictures are doing.</p>
            <p className="mt-2 text-[14px] leading-[1.5] text-body">Drop 6 to 30 product pictures. They stay on your device.</p>
            <a href="/audit" className="band-cta j-pill">Audit your catalog<span className="band-chip" aria-hidden="true"><svg width="13" height="11" viewBox="0 0 16 14"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span></a>
        </div>
    );
}

// "Part 3 of 12" for a post in a named series; nothing for the first ten.
const partOf = (post) => (post.series !== DEFAULT_SERIES && post.parts > 1 ? `Part ${post.part} of ${post.parts}` : '');

// A post as a card: the picture with its tags on it, the reading time under it, then the title with
// an arrow. Every card shares one hover (the Work cards on the home copy it): the picture scales to
// 1.02 over 500 ms and the arrow turns orange.
// A post without a cover wears a garment from the home's rail on the soft fill.
// `featured`: the first post of the list, large, with its dek. `showSeries`: the series as a tag too.
export function PostCard({ post, wide = false, featured = false, showSeries = false }) {
    const part = partOf(post);
    return (
        <a href={`#/${post.slug}`} data-rgb className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange">
            <div className={`relative overflow-hidden rounded-[10px] bg-fill ${featured ? 'aspect-[4/3] md:aspect-[21/9]' : wide ? 'aspect-[16/9]' : 'aspect-[4/3]'}`}>
                {post.cover
                    ? <img src={post.cover} alt="" loading={featured ? undefined : 'lazy'} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-ease group-hover:scale-[1.02]" />
                    : post.garment
                        ? <img src={post.garment} alt="" loading={featured ? undefined : 'lazy'} className="absolute inset-x-0 bottom-[6%] top-[12%] m-auto h-[82%] w-full object-contain transition-transform duration-500 ease-ease group-hover:scale-[1.02]" />
                        : <EmberArt emotion={post.emotion} className="absolute inset-0" />}
                <div className="img-tags">
                    {featured && <span className="img-tag">Featured</span>}
                    {showSeries && post.series !== DEFAULT_SERIES && <span className="img-tag">{post.series}</span>}
                    <span className="img-tag"><Glyph emotion={post.emotion} className="h-3 w-3" />{post.emotion}</span>
                </div>
            </div>
            <p className="t-meta mt-4">{part && <>{part} · </>}{post.readMinutes} min read</p>
            {featured ? (
                <>
                    <p className="hd-2 mt-2 flex items-baseline justify-between gap-6">
                        <span className="max-w-[30ch]">{post.title}</span>
                        <span aria-hidden="true" className="text-[0.6em] text-quiet transition-colors duration-300 group-hover:text-orange">→</span>
                    </p>
                    {post.dek && <p className="t-body mt-3 max-w-[52ch]">{post.dek}</p>}
                </>
            ) : (
                <p className="t-card mt-2 flex items-baseline justify-between gap-4">
                    <span>{post.title}</span>
                    <span aria-hidden="true" className="text-quiet transition-colors duration-300 group-hover:text-orange">→</span>
                </p>
            )}
        </a>
    );
}

// Back to the journal's front page: in place (no reload) when we are already on /journal.
// `search` keeps (or sets) the series filter: /journal?series=under-the-hood.
export function toIndex(e, search = location.search) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    history.pushState(null, '', `/journal${search}`);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function Post({ post }) {
    const reduce = useReducedMotion();
    const body = useRef(null);
    const { scrollYProgress: bodyProgress } = useScroll({ target: body, offset: ['start 0.6', 'end 0.9'] });
    const progress = useSpring(bodyProgress, { stiffness: 200, damping: 34, restDelta: 0.001 });
    const active = useActiveSection(post.toc.map((t) => t.id));
    const next = nextPost(post.slug);
    const part = partOf(post);
    const seriesSearch = `?series=${seriesSlug(post.series)}`;
    const seriesHref = `/journal${seriesSearch}`;
    const toSeries = (e) => toIndex(e, seriesSearch);

    // the body's own buttons (it is HTML from the markdown): Copy on every code block
    useEffect(() => {
        const el = body.current;
        if (!el) return;
        const onClick = async (e) => {
            const btn = e.target.closest('[data-copy]');
            if (!btn) return;
            const code = btn.closest('.j-code')?.querySelector('code');
            if (!code) return;
            const ok = await copyText(code.innerText);
            btn.textContent = ok ? 'Copied' : 'Press ⌘C';
            btn.classList.add('is-done');
            clearTimeout(btn._t);
            btn._t = setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('is-done'); }, 1800);
        };
        el.addEventListener('click', onClick);
        return () => el.removeEventListener('click', onClick);
    }, [post.slug]);
    const up = (i) => ({ initial: reduce ? false : { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: fade(i) });

    return (
        <article>
            <motion.div className="j-progress" style={{ scaleX: reduce ? bodyProgress : progress }} aria-hidden="true" />

            {/* the header band, after Ramp's blog: the words on the left, the picture on the right */}
            <header className="j-head">
                <div className="wrap j-head-grid">
                    <motion.div {...up(0)} className="j-head-text">
                        <nav aria-label="Breadcrumb" className="j-crumbs">
                            <a href="/journal" onClick={(e) => toIndex(e, '')}>Journal</a>
                            <span aria-hidden="true">›</span>
                            <a href={seriesHref} onClick={toSeries}>{post.series}</a>
                        </nav>
                        <p className="t-meta mt-5">{part && <>{part} · </>}{post.readMinutes} min read</p>
                        <h1 className="j-title mt-3">{post.title}</h1>
                        {post.dek && <p className="j-dek mt-5">{post.dek}</p>}
                    </motion.div>
                    <motion.div {...up(2)} className="j-head-art">
                        <div className="relative aspect-[4/3] overflow-hidden rounded-[10px] bg-fill-2">
                            {post.cover
                                ? <img src={post.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
                                : post.garment
                                    ? <img src={post.garment} alt="" className="absolute inset-x-0 bottom-[6%] top-[12%] m-auto h-[82%] w-full object-contain" />
                                    : <EmberArt emotion={post.emotion} className="absolute inset-0" />}
                            <div className="img-tags">
                                <span className="img-tag"><Glyph emotion={post.emotion} className="h-3 w-3" />{post.emotion}</span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </header>

            {/* the body: a sticky column on the left (the link, the contents, the audit), the read on the right */}
            <div className="wrap mt-[clamp(40px,5vw,88px)]">
                <div className="j-body-grid">
                    <aside className="j-rail">
                        <div className="j-rail-in">
                            <Share post={post} />
                            {post.toc.length > 0 && (
                                <nav aria-label="In this article">
                                    <p className="t-meta mb-3">In this article</p>
                                    <TocList toc={post.toc} active={active} />
                                </nav>
                            )}
                            <AuditCard />
                        </div>
                    </aside>
                    <div className="j-read">
                        <MobileToc toc={post.toc} active={active} />
                        <div ref={body} className="j-prose" dangerouslySetInnerHTML={{ __html: post.html }} />
                        <div className="mt-14 flex max-w-[68ch] flex-wrap items-center gap-x-6 gap-y-4 border-t border-hair pt-6">
                            <div className="lg:hidden"><Share post={post} /></div>
                            <a href={seriesHref} onClick={toSeries} className="cta">↳ More in {post.series}</a>
                        </div>
                        <AuditCard className="mt-10 max-w-[420px] lg:hidden" />
                    </div>
                </div>
            </div>

            {next && (
                <section className="wrap section" aria-label="Next read">
                    <div className="j-body-grid">
                        <Rise className="j-read">
                            <p className="t-meta mb-4">{next.part === 1 ? `Back to the start of ${post.series}` : 'Next read'}</p>
                            <div className="max-w-[68ch]"><PostCard post={next} wide /></div>
                        </Rise>
                    </div>
                </section>
            )}
        </article>
    );
}
