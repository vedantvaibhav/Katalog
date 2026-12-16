// The journal's front page, white after zypsy.com: one headline on the left, no subtext (the owner,
// 2 Dec 2026: "only headers, no subtext", a little more explanatory than "Journal."), a row of
// series chips (All, then each series; soft fill, the one picked in ink), the first post of the
// list as a large featured card, then the rest as cards three to a row. Each card's tags sit on
// its picture; the reading time and the title (with its arrow) under it.
// The series picked lives in the query (/journal?series=under-the-hood), so it can be linked to and
// never touches the hash that opens a post (/journal#/<slug>).
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { POSTS, SERIES, seriesSlug, seriesFromSlug } from './posts.js';
import { PostCard } from './Post.jsx';
import { Rise } from '../shared/Rise.jsx';

const ALL = 'All';
const readSeries = () => {
    const s = new URLSearchParams(location.search).get('series');
    return (s && seriesFromSlug(s)) || ALL;
};
const count = (s) => (s === ALL ? POSTS.length : POSTS.filter((p) => p.series === s).length);

function SeriesChips({ value, onChange }) {
    if (SERIES.length < 2) return null;
    return (
        <div className="j-chips-scroll -mx-[var(--edge)] overflow-x-auto px-[var(--edge)]">
            <div className="flex w-max gap-2" role="group" aria-label="Series">
                {[ALL, ...SERIES].map((s) => (
                    <button key={s} type="button" className="j-chip" aria-pressed={value === s} onClick={() => onChange(s)}>
                        {s}<span className="j-chip-n">{count(s)}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}

export function Index() {
    const [series, setSeriesState] = useState(readSeries);
    const list = useMemo(() => (series === ALL ? POSTS : POSTS.filter((p) => p.series === series)), [series]);
    const [featured, ...rest] = list;

    const setSeries = (s) => {
        setSeriesState(s);
        try { history.replaceState(null, '', s === ALL ? '/journal' : `/journal?series=${seriesSlug(s)}`); } catch { /* sandboxed */ }
    };

    return (
        <section className="wrap pt-[clamp(60px,6.6vw,112px)]" aria-labelledby="journal-h">
            <div className="intro">
                <Rise as="h1" now id="journal-h" className="intro-h hd-xl">How photos sell, and how we test them.</Rise>
            </div>

            <Rise now i={2} className="mt-[clamp(32px,4vw,56px)]">
                <SeriesChips value={series} onChange={setSeries} />
            </Rise>

            {!featured && <p className="t-body mt-14">The first long reads are on their way.</p>}

            <motion.div key={series} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.1, 1] }}>
                {featured && (
                    <Rise now i={3} className="mt-[clamp(28px,3vw,48px)]">
                        <PostCard post={featured} featured showSeries={series === ALL} />
                    </Rise>
                )}

                {rest.length > 0 && (
                    <ul className="mt-[clamp(48px,5vw,88px)] grid gap-x-[clamp(12px,1.6vw,24px)] gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                        {rest.map((p, i) => (
                            <Rise as="li" key={p.slug} i={i % 3}><PostCard post={p} showSeries={series === ALL} /></Rise>
                        ))}
                    </ul>
                )}
            </motion.div>
        </section>
    );
}
