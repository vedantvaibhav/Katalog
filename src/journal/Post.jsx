// One long read: the title rising in word by word, the dek, the body with its table of contents,
// the next read, a share link and the band that leads to the audit and to getting in touch.
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useSpring, useReducedMotion } from 'framer-motion';
import { nextPost, POSTS } from './posts.js';
import { Glyph, EmotionBadge, EmberArt } from './Glyph.jsx';

const rise = [0.19, 1, 0.22, 1];

function SplitTitle({ text }) {
    const reduce = useReducedMotion();
    const words = text.split(/\s+/);
    return (
        <h1 className={`brand max-w-[11em] leading-[.86] text-cream ${text.length > 36 ? 'text-[clamp(48px,8.4vw,128px)]' : 'text-[clamp(56px,12vw,176px)]'}`} aria-label={text}>
            {words.map((w, i) => (
                <span key={i} className="mr-[.2em] inline-block overflow-hidden pb-[.06em] align-bottom last:mr-0" aria-hidden="true">
                    <motion.span
                        className="inline-block"
                        initial={reduce ? false : { y: '105%', rotate: 4 }}
                        animate={{ y: '0%', rotate: 0 }}
                        transition={{ duration: 1.1, delay: 0.15 + i * 0.06, ease: rise }}
                    >
                        {w}{i === words.length - 1 && !/[.?!]$/.test(w) && <span className="dot">.</span>}
                    </motion.span>
                </span>
            ))}
        </h1>
    );
}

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
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: reduce ? 'auto' : 'smooth' });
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
                        className={`group flex w-full items-baseline gap-3 border-l py-2 pl-4 text-left text-[14px] leading-snug transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange ${active === t.id ? 'border-orange text-cream' : 'border-line-dark text-cream-3 hover:text-cream'}`}
                        aria-current={active === t.id ? 'location' : undefined}
                    >
                        <span className={`text-[11px] ${active === t.id ? 'text-orange' : 'text-cream-3'}`} style={{ fontFeatureSettings: '"tnum"' }}>{String(i + 1).padStart(2, '0')}</span>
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
        <div className="mb-8 border border-line-dark lg:hidden">
            <button type="button" className="flex w-full items-center justify-between px-4 py-3" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                <span className="brand text-[22px] text-cream">In this read <span className="font-sans text-[13px] text-cream-3">{toc.length} parts</span></span>
                <span aria-hidden="true" className={`brand text-[26px] text-orange transition-transform duration-300 ${open ? 'rotate-45' : ''}`}>+</span>
            </button>
            <AnimatePresence initial={false}>
                {open && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: rise }} className="overflow-hidden">
                        <div className="px-4 pb-4"><TocList toc={toc} active={active} onPick={() => setOpen(false)} /></div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function Share({ post }) {
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        const url = `${location.origin}/journal#/${post.slug}`;
        try { await navigator.clipboard.writeText(url); }
        catch {
            const t = document.createElement('textarea');
            t.value = url; document.body.appendChild(t); t.select();
            try { document.execCommand('copy'); } catch { /* nothing more to try */ }
            t.remove();
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
    };
    return (
        <button type="button" onClick={copy} className="btn-ghost text-[20px]" aria-live="polite">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></svg>
            {copied ? 'Link copied' : 'Copy the link'}
        </button>
    );
}

function NextRead({ post }) {
    if (!post) return null;
    return (
        <a href={`#/${post.slug}`} className="group relative block overflow-hidden border border-line-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange">
            <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div className="j-shade relative aspect-[4/3] overflow-hidden md:aspect-auto md:min-h-[360px]">
                    {post.cover
                        ? <img src={post.cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.6s] ease-rise group-hover:scale-105" />
                        : <EmberArt emotion={post.emotion} className="absolute inset-0" />}
                </div>
                <div className="flex flex-col justify-between gap-6 p-5 md:p-8">
                    <div>
                        <p className="brand text-[22px] text-orange">Next read</p>
                        <h2 className="brand mt-3 text-[clamp(40px,6vw,88px)] text-cream transition-colors duration-500 group-hover:text-orange">{post.title}</h2>
                        {post.dek && <p className="mt-3 max-w-[44ch] font-serif text-[20px] italic leading-snug text-cream-2">{post.dek}</p>}
                    </div>
                    <span className="inline-flex items-center gap-3 text-[12px] font-medium uppercase tracking-[.14em] text-cream-3">
                        <span className="inline-flex items-center gap-1.5 text-orange"><Glyph emotion={post.emotion} className="h-3.5 w-3.5" />{post.emotion}</span>
                        <span>{post.readMinutes} min read</span>
                        <span aria-hidden="true" className="brand ml-auto text-[30px] text-cream transition-transform duration-500 ease-rise group-hover:translate-x-2">→</span>
                    </span>
                </div>
            </div>
        </a>
    );
}

export function CtaBand() {
    return (
        <section className="relative overflow-hidden bg-studio">
            <div className="absolute inset-0 bg-[radial-gradient(80%_120%_at_20%_0%,rgba(11,4,3,.75),transparent_70%)]" aria-hidden="true" />
            <div className="wrap relative grid gap-8 py-14 md:grid-cols-[1fr_auto] md:items-end md:py-20">
                <div>
                    <h2 className="brand text-[clamp(52px,9vw,136px)] text-cream">See what your pictures<br />could do next<span className="text-night">.</span></h2>
                    <p className="mt-4 max-w-[44ch] font-serif text-[22px] italic leading-snug text-cream md:text-[26px]">Run your brand through the audit, or tell us about your product and the outcome you want.</p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
                    <a href="/audit" className="brand inline-flex items-center justify-center gap-2 bg-night px-7 py-4 text-[24px] text-cream transition-colors duration-300 hover:bg-cream hover:text-night focus-visible:outline focus-visible:outline-2 focus-visible:outline-cream">Run the audit <span aria-hidden="true">→</span></a>
                    <a href="/#/contact" className="brand inline-flex items-center justify-center gap-2 border border-cream/60 bg-night/20 px-7 py-4 text-[24px] !text-cream transition-colors duration-300 hover:border-night hover:bg-night focus-visible:outline focus-visible:outline-2 focus-visible:outline-cream">Get in touch</a>
                </div>
            </div>
        </section>
    );
}

export function Post({ post }) {
    const reduce = useReducedMotion();
    const body = useRef(null);
    const { scrollYProgress: bodyProgress } = useScroll({ target: body, offset: ['start 0.6', 'end 0.9'] });
    const progress = useSpring(bodyProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
    const active = useActiveSection(post.toc.map((t) => t.id));
    const next = nextPost(post.slug);

    return (
        <article>
            <motion.div className="j-progress" style={{ scaleX: reduce ? bodyProgress : progress }} aria-hidden="true" />
            <header className="relative overflow-hidden">
                <div className="j-embers-top" />
                <div className="wrap relative pb-8 pt-4 md:pb-12 md:pt-8">
                    <a href="#/" className="brand inline-flex items-center gap-2 text-[22px] text-cream-3 transition-colors hover:text-orange">
                        <span aria-hidden="true">←</span> Journal
                    </a>
                    <motion.div className="mt-8 flex flex-wrap items-center gap-3 md:mt-12" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
                        <EmotionBadge emotion={post.emotion} />
                        <span className="text-[12px] font-medium uppercase tracking-[.14em] text-cream-3">{post.readMinutes} min read</span>
                    </motion.div>
                    <div className="mt-5"><SplitTitle text={post.title} /></div>
                    {post.dek && (
                        <motion.p
                            className="mt-5 max-w-[36ch] font-serif text-[clamp(24px,3.4vw,40px)] italic leading-[1.12] text-cream-2"
                            initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.5, ease: rise }}
                        >
                            {post.dek}
                        </motion.p>
                    )}
                </div>
                {post.cover && (
                    <motion.div
                        className="j-shade relative mx-auto h-[52svh] max-w-[1560px] overflow-hidden md:h-[72vh]"
                        initial={reduce ? false : { clipPath: 'inset(12% 6% 12% 6%)', opacity: 0 }}
                        animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
                        transition={{ duration: 1.4, delay: 0.35, ease: rise }}
                    >
                        <img src={post.cover} alt="" className="j-kb h-full w-full object-cover" />
                    </motion.div>
                )}
            </header>

            <div className="wrap relative py-[var(--gap)]">
                <div className="lg:grid lg:grid-cols-[minmax(200px,260px)_minmax(0,1fr)] lg:gap-16 xl:gap-24">
                    <aside className="hidden lg:block">
                        {post.toc.length > 0 && (
                            <nav className="sticky top-10" aria-label="In this read">
                                <p className="brand mb-4 text-[22px] text-cream">In this read</p>
                                <TocList toc={post.toc} active={active} />
                                <div className="mt-8"><Share post={post} /></div>
                            </nav>
                        )}
                    </aside>
                    <div>
                        <MobileToc toc={post.toc} active={active} />
                        <div ref={body} className="j-prose" dangerouslySetInnerHTML={{ __html: post.html }} />
                        <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-line-dark pt-6 lg:max-w-[66ch]">
                            <Share post={post} />
                            <a href="#/" className="btn-ghost text-[20px]">All {POSTS.length} reads</a>
                        </div>
                    </div>
                </div>
            </div>

            {next && <div className="wrap pb-[var(--gap)]"><NextRead post={next} /></div>}
            <CtaBand />
        </article>
    );
}
