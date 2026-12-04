// The three pictures of "what you get" (Get.jsx): each shows the thing itself, built from the
// site's own material, and moves once when it scrolls into view (CSS, whatwedo.css `.wd-vis`).
// They speak the page's language: the brand's own picture is the control, ours are variations.
//   TestsVisual    the control (the plain look) among a tight wall of variations of it (the nine
//                  looks of public/work/catalog.jpg, cropped and mirrored), and the one that beat
//                  it, large and ringed: the winner
//   RoundVisual    the control, an arrow, and the variation that beat it as the new control, with
//                  the next rounds waiting behind it
//   LaunchVisual   a new SKU (a garment still) and its first control and variations, fanned out
// They are illustrations: Outcomes carries the tag. Reduced motion shows each in its end state.
import { useRef } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { bySlug } from './data.js';

/** True once the box has scrolled into view (straight away with reduced motion). */
function useSeen(amount = 0.4) {
    const ref = useRef(null);
    const reduce = useReducedMotion();
    const seen = useInView(ref, { once: true, amount });
    return [ref, reduce || seen];
}

// catalog.jpg is a 3 x 3 sheet of one product in nine looks (1116 x 2000, thin white gutters):
// the middle of each column and row, as fractions of the sheet
const CX = [0.165, 0.5, 0.836], CY = [0.166, 0.5, 0.834];
// the plain full-length look stands for the brand's own picture; the variation that beats it is one of
// the sixteen (WIN_VAR below)
const CONTROL = 7;

/** One of the sixteen variations made in one Sloosh sheet (public/work/variations/v01–v16.jpg). */
const vsrc = (n) => `/work/variations/v${String(n).padStart(2, '0')}.jpg`;
function Var({ n, flip = false }) {
    return <span className="wd-look" style={flip ? { transform: 'scaleX(-1)' } : undefined}><img src={vsrc(n)} alt="" loading="lazy" draggable="false" /></span>;
}
// the variation that beat the control, and the rounds waiting behind the new control
const WIN_VAR = 1, NEXT_VARS = [10, 6];

/** One look off the sheet, filling its box (boxes are 5:9 or wider, so a look fills the width). */
function Look({ cell, zoom = 1, dy = 0, flip = false }) {
    const x = CX[cell % 3], y = CY[Math.floor(cell / 3)] + dy;
    return (
        <span className="wd-look" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
            <i style={{ width: `${(314 * zoom).toFixed(0)}%`, transform: `translate(${(-x * 100).toFixed(2)}%, ${(-y * 100).toFixed(2)}%)` }} />
        </span>
    );
}

const hash = (i, s) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(s + 7, 40503)) >>> 0) >>> 3;
// the wall: every tile is a variation of the control, a look of the same product closer, wider or mirrored
// (since 5 Dec 2026 three tiles in five are one of the sixteen variations, so the wall reads as
// many settings of one product, not nine shots repeated)
const WALL = Array.from({ length: 57 }, (_, i) => {
    const zoom = [1, 1, 1.3, 1.65][hash(i, 2) % 4];
    const v = hash(i, 5) % 5 < 3 ? (hash(i, 6) % 16) + 1 : 0;
    return { v, cell: hash(i, 1) % 9, zoom, dy: zoom > 1 ? -0.03 : 0, flip: hash(i, 3) % 3 === 0, delay: hash(i, 4) % 520 };
});

export function TestsVisual() {
    const [ref, seen] = useSeen();
    return (
        <div ref={ref} className={`wd-vis wd-tests ${seen ? 'is-in' : ''}`} role="img" aria-label="The control among dozens of variations of it, and the variation that beat it ringed as the winner">
            <div className="wd-wall" aria-hidden="true">
                <div className="wd-tile wd-control">
                    <Look cell={CONTROL} />
                    <div className="img-tags"><span className="img-tag">Control</span></div>
                </div>
                <div className="wd-tile wd-win">
                    <Var n={WIN_VAR} />
                    <div className="img-tags"><span className="img-tag"><i className="wh-dot" />Winner</span></div>
                </div>
                {WALL.map((t, i) => (
                    <div key={i} className="wd-tile wd-var" style={{ animationDelay: `${t.delay}ms` }}>{t.v ? <Var n={t.v} flip={t.flip} /> : <Look {...t} />}</div>
                ))}
            </div>
            <div className="img-tags" aria-hidden="true"><span className="img-tag">Variations of one control</span></div>
        </div>
    );
}

const LongArrow = () => (
    <svg viewBox="0 0 44 14" aria-hidden="true"><path d="M1 7H43M37 1.5L43 7L37 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export function RoundVisual() {
    const [ref, seen] = useSeen();
    return (
        <div ref={ref} className={`wd-vis wd-round ${seen ? 'is-in' : ''}`} role="img" aria-label="The control, then the variation that beat it as the new control, with the next rounds behind it">
            <div className="wd-then" aria-hidden="true">
                <div className="wd-frame"><Look cell={CONTROL} /></div>
                <div className="img-tags"><span className="img-tag">Control</span></div>
            </div>
            <span className="wd-arrow" aria-hidden="true"><LongArrow /></span>
            <div className="wd-now" aria-hidden="true">
                <div className="wd-frame"><Var n={WIN_VAR} /></div>
                {/* the rounds to come, waiting behind it */}
                <div className="wd-frame wd-next"><Var n={NEXT_VARS[0]} /></div>
                <div className="wd-frame wd-next"><Var n={NEXT_VARS[1]} /></div>
                <div className="img-tags"><span className="img-tag"><i className="wh-dot" />New control</span></div>
            </div>
        </div>
    );
}

const SKU = bySlug.bomber;
// the set made for the new SKU: backdrop, zoom and its centre, mirrored; then where the card sits in
// the fan. The first, plain on white, is its first control; the rest are variations of it.
const FAN = [
    { bg: '#ffffff', z: 1, ox: 50, oy: 50 },
    { bg: '#efe4d8', z: 1.7, ox: 50, oy: 34 },
    { bg: '#1c1c1c', z: 1, ox: 50, oy: 50, flip: true },
    { bg: '#f6d6c2', z: 1.05, ox: 50, oy: 52 },
    { bg: '#e4e7ec', z: 1.5, ox: 50, oy: 72 }
].map((c, i) => ({ ...c, x: 46 + i * 9.5, r: (i - 2) * 4.5, y: Math.abs(i - 2) ** 2 * 2.5 }));

export function LaunchVisual() {
    const [ref, seen] = useSeen();
    return (
        <div ref={ref} className={`wd-vis wd-launch ${seen ? 'is-in' : ''}`} role="img" aria-label={`A new SKU, the ${SKU.title.toLowerCase()}, with its first control and its variations`}>
            <div className="wd-sku" aria-hidden="true"><img src={SKU.src} alt="" draggable="false" /></div>
            <div className="img-tags" aria-hidden="true"><span className="img-tag">New SKU</span></div>
            <div className="wd-fan" aria-hidden="true">
                {FAN.map((c, i) => (
                    <div key={i} className="wd-fan-card"
                        style={{ '--x': `${c.x}%`, '--y': `${c.y}%`, '--r': `${c.r}deg`, '--from': `${(((18 - c.x) / 19) * 100).toFixed(0)}%`, backgroundColor: c.bg, zIndex: FAN.length - i, transitionDelay: `${200 + i * 90}ms` }}>
                        <img src={SKU.src} alt="" draggable="false" style={{ transform: `scale(${c.flip ? -c.z : c.z}, ${c.z})`, transformOrigin: `${c.ox}% ${c.oy}%` }} />
                    </div>
                ))}
            </div>
            <span className="img-tag wd-ready" aria-hidden="true"><i className="wh-dot" />First control and variations, tested</span>
        </div>
    );
}
