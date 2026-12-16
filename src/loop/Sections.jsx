// /loop's plain sections after the board: the small call-out under it (where a loop is tested, as
// platform logos in their own colours, centred), and the proof: one headline and five numbers from
// the case studies as hairline cells counting up (each says whose it is, so the headline needs no
// subtext). The page then ends on the Shell's band (the owner, 2 Dec 2026: that is "more than
// enough"; the two case cards, the closing buttons and "Then it runs again." were taken out).
// Things fade up as they arrive (Rise). The held scenes are Wheel.jsx and Board.jsx (the board's
// headline is inside its scene).
import { Rise } from '../shared/Rise.jsx';
import { PLATFORMS } from './platforms.js';
import { Ticker, useStill } from './fx.jsx';

/** Where it's tested: one quiet centred call-out under the board. Not a section of its own. */
export function Platforms() {
    const still = useStill();
    return (
        <div className={`lp-plat-wrap lp-fit${still ? ' is-still' : ''}`}>
            <Rise className="lp-plat">
                <p className="lp-plat-label" id="plat-h">Tested where you actually sell</p>
                <ul className="lp-plat-list" aria-labelledby="plat-h">
                    {PLATFORMS.map((p) => (
                        <li key={p.name} className="lp-plat-item">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                {p.parts ? p.parts.map(([fill, d]) => <path key={fill} d={d} fill={fill} />) : <path d={p.d} fill={p.color} />}
                            </svg>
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
            {/* v2: on a lilac panel, the numbers on white cards (after Ploy) */}
            <div className="panel panel-lilac">
            <div className="intro">
                <Rise as="h2" id="proof-h" className="intro-h hd-xl">Loops already live.</Rise>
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
            </div>
        </section>
    );
}
