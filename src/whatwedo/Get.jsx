// What ctrl hands you, the first half of /how-it-works (the owner, 2 Dec 2026: one header, what you
// get shown so it explains itself, then everything leads to the Warehouse).
// The words follow the owner's positioning rule of the same day: KTLG is conversion rate
// optimisation for catalog pictures. A brand's own pictures are THE CONTROL (respected, never
// called bad, tired or stale, never set against "most brands"); we make VARIATIONS, test them
// against the control with real shoppers, and a variation ships only if it beats the control.
//   Hero      "We make product pages sell more." alone, full width (the owner: no subtext,
//             "everything should be included in the main header"), and the ink pill to the audit
//   Outcomes  no headline, a small label; three rows, the words on the left and a picture on the
//             right that shows the thing itself (Visuals.jsx): a name and one line, no link (the
//             owner: the three "See how…" links all went to the same place)
//   Bridge    one quiet hairline row that ties the three to the Warehouse
//   Brands    the logos (src/brands.js), small, in soft-fill cells; it closes the page
import { BRANDS } from '../brands.js';
import { Rise } from '../shared/Rise.jsx';
import { TestsVisual, RoundVisual, LaunchVisual } from './Visuals.jsx';

const ArrowChip = () => (
    <span className="band-chip" aria-hidden="true">
        <svg width="15" height="13" viewBox="0 0 16 14"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </span>
);

export function Hero() {
    return (
        <section className="wrap wd-hero" aria-labelledby="wd-h">
            <div className="intro">
                <Rise as="h1" now id="wd-h" className="intro-h hd-xl">We make product<br /> pages sell more.</Rise>
            </div>
            <Rise now i={1}>
                <a href="/audit" className="band-cta wd-pill">Audit my product page<ArrowChip /></a>
            </Rise>
        </section>
    );
}

const OUTCOMES = [
    { name: 'Only the winner goes live', line: 'We make hundreds of takes on your current photo. The one that sells more ships.', Visual: TestsVisual },
    // the owner's copy of 11 Dec 2026 keeps this row's picture but drops its words: the left column stays empty
    { name: null, line: null, Visual: RoundVisual },
    { name: 'New drops start tested.', line: 'A new SKU shows up with its first photo and its challengers, tested before launch.', Visual: LaunchVisual }
];

export function Outcomes() {
    return (
        <section className="wrap wd-get" aria-label="What you get">
            <p className="wd-get-top">
                <span className="t-meta">What you get</span>
                <span className="tag">Sample pictures, not client data</span>
            </p>
            <ul className="wd-rows">
                {OUTCOMES.map(({ name, line, Visual }, i) => (
                    <li key={i} className="wd-row">
                        {name && (
                            <Rise className="wd-row-words">
                                <h2 className="wd-row-name">{name}</h2>
                                <p className="t-body wd-row-line">{line}</p>
                            </Rise>
                        )}
                        <Visual />
                    </li>
                ))}
            </ul>
        </section>
    );
}

export function Bridge() {
    return (
        <section className="wrap wd-bridge" aria-label="What the three share">
            <Rise as="p" className="wd-bridge-line"><i className="wh-dot" aria-hidden="true" />All three run on one memory: every photo, take and result, kept in one place.</Rise>
        </section>
    );
}

const unescape = (s) => s.replace(/&amp;/g, '&');

export function Brands() {
    return (
        <section className="wrap section" aria-labelledby="brands-h">
            {/* v2: on a sky panel, the logos on white cells (after Ploy) */}
            <div className="panel panel-sky">
            <div className="intro">
                <Rise as="h2" id="brands-h" className="intro-h hd-xl">Brands we've made sell.</Rise>
            </div>
            <Rise as="ul" i={1} className="wd-logos">
                {BRANDS.map(([file, name, w, h]) => (
                    <li key={file}><img src={`/brands/${file}.png`} alt={unescape(name)} width={w} height={h} loading="lazy" draggable="false" /></li>
                ))}
            </Rise>
            </div>
        </section>
    );
}
