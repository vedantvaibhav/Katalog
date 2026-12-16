// The journal, its own blog: /journal is the front page (Index.jsx, the posts as cards) and
// /journal#/<slug> reads a post (its top bar: the logo and "← Journal" only). Changing the hash crossfades from one view to the next and starts
// it at the top.
import { useEffect, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { Shell } from '../shared/Shell.jsx';
import { NAME } from '../shared/copy.js';
import { POSTS, findPost } from './posts.js';
import { Post, PostCard, toIndex } from './Post.jsx';
import { Index } from './Index.jsx';
import { Rise } from '../shared/Rise.jsx';
import './journal.css';

const readHash = () => {
    const m = /^#\/?([^?#]*)/.exec(location.hash || '');
    return m ? decodeURIComponent(m[1]).replace(/\/+$/, '') : '';
};

const DEFAULT_DESC = 'Long reads on brands as visual-first media: product pages, merchandising and the emotions photos create.';
function setMeta(title, desc) {
    document.title = title;
    const m = document.querySelector('meta[name="description"]');
    if (m) m.setAttribute('content', desc || DEFAULT_DESC);
}

function NotFound({ slug }) {
    return (
        <section className="wrap pt-[clamp(60px,6.6vw,112px)]">
            <div className="intro">
                <Rise as="h1" now className="intro-h hd-xl">This read has wandered off.</Rise>
                <Rise as="p" now i={1} className="intro-p t-body">Nothing is filed under “{slug}”. Try one of these instead, or see every read.</Rise>
            </div>
            <ul className="mt-14 grid gap-x-[clamp(12px,1.6vw,24px)] gap-y-10 md:grid-cols-3">
                {POSTS.slice(0, 3).map((p, i) => <Rise as="li" key={p.slug} i={i}><PostCard post={p} /></Rise>)}
            </ul>
            <a href="/journal" className="cta mt-10">↳ All reads</a>
        </section>
    );
}

export default function App() {
    const [slug, setSlug] = useState(readHash);
    useEffect(() => {
        const on = () => setSlug(readHash());
        window.addEventListener('hashchange', on);
        window.addEventListener('popstate', on);
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        return () => { window.removeEventListener('hashchange', on); window.removeEventListener('popstate', on); };
    }, []);

    const post = slug ? findPost(slug) : null;
    useEffect(() => {
        if (!slug) setMeta(`Journal · ${NAME}`);
        else if (post) setMeta(`${post.title} · ${NAME}`, post.dek);
        else setMeta(`Not found · ${NAME}`);
    }, [slug, post]);

    const view = !slug ? <Index /> : post ? <Post post={post} /> : <NotFound slug={slug} />;

    return (
        <MotionConfig reducedMotion="user">
            {/* a post's top bar shows only "← Journal", back to the front page with its series filter */}
            <Shell current="/journal" back={post ? { href: `/journal${location.search}`, label: 'Journal', onClick: toIndex } : undefined}>
                <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
                    <motion.div
                        key={slug || '__index'}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.35, ease: [0.2, 0.7, 0.1, 1] } }}
                        exit={{ opacity: 0, transition: { duration: 0.15, ease: [0.65, 0, 0.35, 1] } }}
                    >
                        {view}
                    </motion.div>
                </AnimatePresence>
            </Shell>
        </MotionConfig>
    );
}
