// The journal, at /journal: the index, or one post at /journal#/<slug>. Changing the hash
// crossfades from one to the other and starts the new one at the top.
import { useEffect, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { Shell } from '../shared/Shell.jsx';
import { NAME } from '../shared/copy.js';
import { POSTS, findPost } from './posts.js';
import { Index } from './Index.jsx';
import { Post, CtaBand } from './Post.jsx';
import './journal.css';

const readHash = () => {
    const m = /^#\/?([^?#]*)/.exec(location.hash || '');
    return m ? decodeURIComponent(m[1]).replace(/\/+$/, '') : '';
};

const DEFAULT_DESC = 'Long reads on brands as visual-first media: catalogs, merchandising and the emotions pictures create.';
function setMeta(title, desc) {
    document.title = title;
    const m = document.querySelector('meta[name="description"]');
    if (m) m.setAttribute('content', desc || DEFAULT_DESC);
}

function NotFound({ slug }) {
    return (
        <>
            <section className="relative overflow-hidden">
                <div className="j-embers-top" />
                <div className="wrap relative pb-[var(--gap)] pt-10">
                    <p className="brand text-[22px] text-orange">Not in the archive</p>
                    <h1 className="h-page mt-4 max-w-[12ch] text-cream">This read has wandered off<span className="dot">.</span></h1>
                    <p className="mt-5 max-w-[40ch] font-serif text-[26px] italic leading-snug text-cream-2">
                        Nothing is filed under <span className="not-italic text-cream">“{slug}”</span>. Try one of these instead.
                    </p>
                    <ul className="hairgrid mt-10 md:grid-cols-3">
                        {POSTS.slice(0, 3).map((p) => (
                            <li key={p.slug}>
                                <a href={`#/${p.slug}`} className="group block p-5 transition-colors hover:bg-night-2">
                                    <span className="text-[12px] font-medium uppercase tracking-[.14em] text-orange">{p.emotion} · {p.readMinutes} min</span>
                                    <span className="brand mt-2 block text-[34px] text-cream group-hover:text-orange">{p.title}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                    <a href="#/" className="btn mt-8">Back to the journal</a>
                </div>
            </section>
            <CtaBand />
        </>
    );
}

export default function App() {
    const [slug, setSlug] = useState(readHash);
    useEffect(() => {
        const on = () => setSlug(readHash());
        window.addEventListener('hashchange', on);
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        return () => window.removeEventListener('hashchange', on);
    }, []);

    const post = slug ? findPost(slug) : null;
    useEffect(() => {
        if (!slug) setMeta(`Journal · ${NAME}`);
        else if (post) setMeta(`${post.title} · Journal · ${NAME}`, post.dek);
        else setMeta(`Not found · Journal · ${NAME}`);
    }, [slug, post]);

    const view = !slug ? <Index /> : post ? <Post post={post} /> : <NotFound slug={slug} />;

    return (
        <MotionConfig reducedMotion="user">
            <Shell current="/journal">
                <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
                    <motion.div
                        key={slug || '__index'}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.55, ease: [0.2, 0.7, 0.1, 1] } }}
                        exit={{ opacity: 0, transition: { duration: 0.3, ease: [0.65, 0, 0.35, 1] } }}
                    >
                        {view}
                    </motion.div>
                </AnimatePresence>
            </Shell>
        </MotionConfig>
    );
}
