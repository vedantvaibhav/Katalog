// /loop's plain sections round the board: the headline over it, the small call-out under it (where
// a loop is tested, as platform glyphs), and the proof: one headline and five numbers from the case
// studies as hairline cells counting up (each says whose it is, so the headline needs no subtext).
// The page then ends on the Shell's band (the owner, 2 Dec 2026: that is "more than enough"; the
// two case cards, the closing buttons and "Then it runs again." were taken out). Things fade up as
// they arrive (Rise). The held scenes are Wheel.jsx and Board.jsx.
import { Rise } from '../shared/Rise.jsx';
import { PLATFORMS } from './platforms.js';
import { Ticker, useStill } from './fx.jsx';

/** The way into the board. The winner off the wheel's shelf goes down past here into the board
 * (hand.js) before this comes up, so the picture never crosses the words. */
export function Compete() {
    const still = useStill();
    return (
        <section className={`wrap ${still ? 'section' : 'lp-after-wheel'}`} aria-labelledby="compete-h">
            <div className="intro">
                <Rise as="h2" id="compete-h" className="intro-h hd-xl lp-compete-h">One control. Three hundred variations.</Rise>
            </div>
        </section>
    );
}

/** Where it's tested: one quiet row under the board, on the board's own width. Not a section of its own. */
export function Platforms() {
    const still = useStill();
    return (
        <div className={`lp-plat-wrap lp-fit${still ? ' is-still' : ''}`}>
            <Rise className="lp-plat">
                <p className="lp-plat-label" id="plat-h">Tested where you sell</p>
                <ul className="lp-plat-list" aria-labelledby="plat-h">
                    {PLATFORMS.map((p) => (
                        <li key={p.name} className="lp-plat-item">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={p.d} /></svg>
                            {p.name}
                        </li>
                    ))}
                </ul>
            </Rise>
        </div>
    );
}

const STATS = [
    { n: '50%', l: 'faster to go live', who: 'SHEIN' },
    { n: '88%', l: 'fewer attempts to reach a usable image', who: 'SHEIN' },
    { n: '114%', l: 'better ROAS', who: 'Derby' },
    { n: '5.2', l: 'average ROAS', who: 'Crafeed' },
    { n: '5,000+', l: 'SKUs a month', who: 'SHEIN' }
];

export function Proof() {
    return (
        <section className="wrap section" aria-labelledby="proof-h">
            <div className="intro">
                <Rise as="h2" id="proof-h" className="intro-h hd-xl">Loops already running.</Rise>
            </div>
            <ul className="hairgrid lp-stats lp-mt-12">
                {STATS.map((s, i) => (
                    <Rise as="li" key={s.l} i={i} className="lp-stat">
                        <Ticker value={s.n} className="lp-stat-n" />
                        <p className="t-body mt-3">{s.l}</p>
                        <p className="t-meta mt-1">{s.who}</p>
                    </Rise>
                ))}
            </ul>
        </section>
    );
}
