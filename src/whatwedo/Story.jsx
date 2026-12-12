// The Warehouse told as ONE pinned scroll, and as one chain (the owner, 2 Dec 2026: "showcase that
// through a scroll", then "explained a bit more nicely so that it all connects"). Each step's line
// picks up the last word of the one before it, a trail over the line shows the whole chain and
// where you are in it, and ONE thing is carried through all six steps: the trench, its pictures,
// and the picture of it that won. In the page's words (the brand's own picture is the control,
// ours are variations of it):
//   1  SKU                     It starts with every product you sell.        the shelf of eight
//   2  Photo and its takes     Each product keeps its photo and every        the trench's drawer opens: the control,
//                              take on it.                                   five variations fanning out beside it
//   3  Tests                   Every take keeps its test result.             each gets the place it ran, a bar runs
//   4  Winner                  Each test keeps its winner.                   one is ringed; the rest step back
//   5  Traits                  Winners have things in common. The            the winner goes back to its place on the
//                              Warehouse spots them.                         shelf, still ringed, and its three traits
//                                                                            pass, lighting the garments that share them
//                                                                            (a chip hovered or tapped takes over)
//   6  Next round              So the next round starts from what            the winner steps aside and the next round's
//                              already sells.                                three hundred (tiles.js) turn over to its
//                                                                            trait and its backdrop
// Pinned, and gliding like the wheel on /loop (src/loop/Wheel.jsx): where the page is scrolled to
// sets a target step, and the scene glides there on its own clock (an exponential ease, time
// constant 0.45 s), so each step holds while you scroll, then slides. The words sit on the left
// (columns 1-5): the trail, the line, the arrows and the count; the scene on the right. On phones
// the scene is above and the words under it on white. The words only come once the scene is
// pinned, so they never stand under the chapter's headline. Per-frame work writes styles straight
// to the nodes; React renders only when the step or the trait changes. Reduced motion gets four
// still pictures.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { GARMENTS, TRAITS, bySlug, lerp, clamp01, ease } from './data.js';
import { EASE } from '../shared/Rise.jsx';
import { Icon } from './Icon.jsx';
import { fit, paint, loadStills, LEARNED, LED_BG } from './tiles.js';

const G = bySlug.trench;                  // the one SKU the story follows
const HERO = GARMENTS.indexOf(G);         // its place on the shelf
// a step: its name on the trail, and its line
const STEPS = [
    ['SKU', 'It starts with every product you sell.'],
    ['Photo and its takes', 'Each product keeps its photo and every take on it.'],
    ['Tests', 'Every take keeps its test result.'],
    ['Winner', 'Each test keeps its winner.'],
    ['Traits', 'Winners have things in common. The Warehouse spots them.'],
    ['Next round', 'So the next round starts from what already sells.']
];
const LINES = STEPS.map((s) => s[1]);
const N = STEPS.length;
const TRAIT_STEP = 4, LAST = N - 1;
// the traits that pass by themselves while step 5 is scrolled: the winner's own, the one the next round is led by last
const AUTO = TRAITS.filter((t) => t.ids.includes(G.slug)).map((t) => t.id).sort((a, b) => (a === LEARNED.id) - (b === LEARNED.id));
// the one garment's pictures (illustrative): the first is the control, the rest variations of it.
// Backdrop, zoom and its centre, mirrored, then where it was tested
const PICS = [
    { bg: '#f4f3f1', z: 1, ox: 50, oy: 50, test: 'Product page' },
    { bg: '#ecebe8', z: 1.9, ox: 50, oy: 18, test: 'Search ad' },
    { bg: '#efe4d8', z: 1, ox: 50, oy: 50, flip: true, test: 'Email' },
    { bg: LED_BG, z: 1.05, ox: 50, oy: 52, test: 'Social ad' },
    { bg: '#e4e7ec', z: 1.5, ox: 50, oy: 82, test: 'Marketplace' },
    { bg: '#1c1c1c', z: 1, ox: 50, oy: 50, flip: true, test: 'Lookbook' }
];
const WIN = 3;
// step 6: the winner stands in a column on the left, the next round fills the rest (whatwedo.css `.ws-canvas`)
const SIDE = 0.24, REST = 0.72;

// The scroll, in viewport heights: a stretch a step, a shorter one for each trait, a hold at the end
const STEP = 0.65, SUB = 0.3, HOLD = 0.5, TAU = 0.45, TAU_WAVE = 0.7;
const STOPS = [];
{
    let at = 0;
    STEPS.forEach((_, step) => {
        if (step !== TRAIT_STEP) { STOPS.push({ step, at }); at += STEP; return; }
        AUTO.forEach((trait, k) => { STOPS.push({ step, trait, at }); at += k < AUTO.length - 1 ? SUB : STEP; });
    });
}
const TALL = STOPS[STOPS.length - 1].at + HOLD;
const pad2 = (n) => String(n).padStart(2, '0');

function Picture({ pic }) {
    return (
        <span className="ws-img" style={{ backgroundColor: pic.bg }}>
            <img src={G.src} alt="" draggable="false"
                style={{ transform: `scale(${pic.flip ? -pic.z : pic.z}, ${pic.z})`, transformOrigin: `${pic.ox}% ${pic.oy}%` }} />
        </span>
    );
}

const Arrow = ({ back }) => (
    <svg width="15" height="13" viewBox="0 0 16 14" aria-hidden="true">
        <path d={back ? 'M15 7H1M6 2L1 7L6 12' : 'M1 7H15M10 2L15 7L10 12'} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

/** The chain, and where you are in it: the links behind you in ink, this one marked, the rest still grey. */
function Trail({ active }) {
    return (
        <ol className="ws-trail" aria-hidden="true">
            {STEPS.map(([name], i) => (
                <li key={name} className={i < active ? 'is-done' : i === active ? 'is-now' : ''}>
                    {i === active && <i className="wh-dot" />}{name}
                </li>
            ))}
        </ol>
    );
}

/** The trait chips: hover lights a trait (mouse), a tap keeps it on. `shown` is the trait that is lit. */
function Chips({ shown, pinned, owned, onHover, onPin }) {
    const mouse = (e) => e.pointerType === 'mouse';
    return TRAITS.map((t) => (
        <button key={t.id} type="button" aria-pressed={pinned === t.id}
            className={`tr-chip ${shown === t.id ? 'is-on' : ''} ${!shown && owned && t.ids.includes(owned) ? 'is-owned' : ''}`}
            onPointerEnter={(e) => mouse(e) && onHover(t.id)}
            onPointerLeave={(e) => mouse(e) && onHover(null)}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && onHover(t.id)} onBlur={() => onHover(null)}
            onClick={() => onPin(pinned === t.id ? null : t.id)}>
            <Icon name={t.icon} className="tr-icon" />{t.label}
        </button>
    ));
}

const has = (trait, g) => !!trait && trait.ids.includes(g.slug);
const TraitTag = ({ trait }) => <span className="img-tag ws-trait-tag"><i className="wh-dot" />{trait.label}</span>;

/** A garment's cell on the shelf: lit or dim for a trait. `won`: the cell is the winner's (the still shelf). */
function Cell({ g, trait, still = false, won = false, nodeRef, ...rest }) {
    return (
        <li ref={nodeRef} className={`ws-cell ${still ? 'is-still' : ''} ${won ? 'is-win' : ''} ${!trait ? '' : has(trait, g) ? 'is-lit' : 'is-dim'}`} {...rest}>
            <span className="ws-pic" style={won ? { backgroundColor: PICS[WIN].bg } : undefined}><img src={g.src} alt={g.title} draggable="false" /></span>
            <div className="img-tags">
                <span className="img-tag">{won ? <><i className="wh-dot" />Winner</> : g.sku}</span>
                {has(trait, g) && <TraitTag trait={trait} />}
            </div>
        </li>
    );
}

/** The next round's three hundred at their end state, for reduced motion. */
function StillTiles() {
    const box = useRef(null), cv = useRef(null);
    useEffect(() => {
        let grid = null;
        const imgs = loadStills(() => draw());
        function draw() {
            if (!box.current) return;
            grid = fit(box.current.clientWidth, box.current.clientHeight, grid);
            paint(cv.current, grid, 1, imgs);
        }
        draw();
        addEventListener('resize', draw);
        return () => removeEventListener('resize', draw);
    }, []);
    return <div ref={box} className="ws-still-tiles"><canvas ref={cv} className="ws-canvas is-still" aria-hidden="true" /></div>;
}

function Still() {
    const [pinned, setPinned] = useState(LEARNED.id);
    const trait = TRAITS.find((t) => t.id === pinned);
    const Caption = ({ from, to = from }) => (
        <figcaption>
            <span className="t-meta">{pad2(from + 1)}{to > from ? `–${pad2(to + 1)}` : ''} / {pad2(N)}</span>
            <span className="ws-still-line">{LINES.slice(from, to + 1).join(' ')}</span>
        </figcaption>
    );
    return (
        <section className="wrap ws-still" aria-label="What the Warehouse keeps, step by step">
            <figure>
                <ul className="ws-still-shelf">{GARMENTS.map((g) => <Cell key={g.slug} g={g} still />)}</ul>
                <Caption from={0} />
            </figure>
            <figure>
                <div className="ws-still-pics">
                    {PICS.map((pic, k) => (
                        <div key={k} className={`ws-card is-still ${k === WIN ? 'is-win' : ''}`}>
                            <Picture pic={pic} />
                            <div className="img-tags">
                                {k === 0 && <span className="img-tag">Control</span>}
                                <span className="img-tag">{pic.test}</span>
                                {k === WIN && <span className="img-tag"><i className="wh-dot" />Winner</span>}
                            </div>
                        </div>
                    ))}
                </div>
                <Caption from={1} to={3} />
            </figure>
            <figure>
                <div className="ws-chips is-still" role="group" aria-label="Example traits"><Chips shown={pinned} pinned={pinned} onHover={() => {}} onPin={setPinned} /></div>
                <ul className="ws-still-shelf">{GARMENTS.map((g) => <Cell key={g.slug} g={g} trait={trait} won={g === G} still />)}</ul>
                <Caption from={4} />
            </figure>
            <figure>
                <StillTiles />
                <Caption from={5} />
            </figure>
            <p className="ws-still-note"><span className="tag">A sample, not client data.</span></p>
        </section>
    );
}

export function Story() {
    const reduce = useReducedMotion();
    const section = useRef(null), pin = useRef(null), box = useRef(null), panel = useRef(null);
    const shelf = useRef(null), chips = useRef(null), cells = useRef([]);
    const cards = useRef([]), skuTag = useRef(null), ctlTag = useRef(null), testTags = useRef([]), bars = useRef([]), winTag = useRef(null);
    const canvas = useRef(null), ledTag = useRef(null);
    const [active, setActive] = useState(0);          // the step whose line is up
    const [auto, setAuto] = useState(null);           // the trait the scroll has lit
    const [hover, setHover] = useState(null);         // a trait under the pointer
    const [pinned, setPinned] = useState(null);       // a trait tapped; the next stop lets it go
    const [garment, setGarment] = useState(null);     // a garment under the pointer
    const at = useRef({ stop: -1, step: 0 });

    useEffect(() => {
        if (reduce) return;
        let raf = 0, last = 0, dirty = true, drawn = -1, grid = null;
        // where the scene is now: its step (0..5, gliding) and the wave across the three hundred
        const now = { p: 0, w: 0, live: false };
        const imgs = loadStills(() => { dirty = true; });
        const frame = (t) => {
            raf = requestAnimationFrame(frame);
            const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
            last = t;
            const el = section.current, bx = box.current;
            if (!el || !bx) return;
            const vh = window.innerHeight;
            const top = el.getBoundingClientRect().top;
            if (top > vh || top < -(TALL + 1) * vh) { now.live = false; return; }     // off screen
            const y = Math.max(0, -top) / vh;                     // how far in, in viewport heights

            // the target: the stop this stretch of the scroll belongs to
            let si = 0;
            for (let i = 1; i < STOPS.length; i++) if (y >= (STOPS[i - 1].at + STOPS[i].at) / 2) si = i;
            const stop = STOPS[si];
            // the scene glides there on its own clock (and jumps there when it first comes on screen)
            const k = now.live ? 1 - Math.exp(-dt / TAU) : 1;
            now.p += (stop.step - now.p) * k;
            if (Math.abs(stop.step - now.p) < 0.0005) now.p = stop.step;
            // the three hundred turn over once they are up, a little slower
            const wave = stop.step === LAST && now.p > LAST - 0.15 ? 1 : 0;
            now.w += (wave - now.w) * (now.live ? 1 - Math.exp(-dt / (wave ? TAU_WAVE : TAU * 0.6)) : 1);
            if (Math.abs(wave - now.w) < 0.0005) now.w = wave;
            now.live = true;
            const p = now.p;

            const W = bx.clientWidth, H = bx.clientHeight;
            // the shelf: four by two, as large as fits (under the chips while the traits are up)
            const sg = Math.max(8, Math.min(14, W * 0.02));
            const shelfIn = (room) => {
                let cw = (W - sg * 3) / 4, ch = cw * 1.25;
                if (ch * 2 + sg > room) { ch = (room - sg) / 2; cw = ch * 0.8; }
                return { cw, ch, w: cw * 4 + sg * 3, h: ch * 2 + sg };
            };
            const withTraits = p > 2;
            const chipsH = withTraits && chips.current ? chips.current.offsetHeight + 16 : 0;
            const S = shelfIn(H - chipsH);
            const sx = (W - S.w) / 2, blockTop = (H - (chipsH + S.h)) / 2, sy = blockTop + chipsH;
            const cellAt = (i) => [sx + (i % 4) * (S.cw + sg), sy + Math.floor(i / 4) * (S.ch + sg)];
            GARMENTS.forEach((_, i) => {
                const node = cells.current[i];
                if (!node) return;
                const [x, yy] = cellAt(i);
                node.style.width = `${S.cw.toFixed(1)}px`;
                node.style.height = `${S.ch.toFixed(1)}px`;
                node.style.transform = `translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, 0)`;
                // while the traits are up, the winner itself stands in the trench's place
                if (i === HERO) node.style.opacity = withTraits ? '0' : '';
            });
            if (shelf.current) {
                const o = withTraits ? clamp01((p - 3.45) / 0.55) * (1 - clamp01((p - TRAIT_STEP) / 0.45)) : 1 - clamp01(p / 0.45);
                shelf.current.style.opacity = o.toFixed(3);
                shelf.current.style.visibility = o > 0 ? 'visible' : 'hidden';
                shelf.current.style.pointerEvents = withTraits && o > 0.6 ? 'auto' : 'none';
            }
            if (chips.current) {
                const c = chips.current.style;
                c.left = `${sx.toFixed(1)}px`;
                c.transform = `translate3d(0, ${blockTop.toFixed(1)}px, 0)`;
                c.visibility = withTraits ? 'visible' : 'hidden';
            }

            // one drawer opens: the control stays the garment's own picture, and its variations leave
            // its place on the shelf and fan out beside it, six in all
            const P = shelfIn(H);
            const hx = (W - P.w) / 2 + (HERO % 4) * (P.cw + sg), hy = (H - P.h) / 2 + Math.floor(HERO / 4) * (P.ch + sg);
            const gap = Math.max(8, Math.min(14, W * 0.012));
            let cw = (W - gap * 2) / 3, ch = cw * 1.25;
            if (ch * 2 + gap > H) { ch = (H - gap) / 2; cw = ch * 0.8; }
            const gx = (W - (cw * 3 + gap * 2)) / 2, gy = (H - (ch * 2 + gap)) / 2;
            const fan = clamp01(p), tests = clamp01(p - 1), won = clamp01(p - 2), gone = clamp01((p - 3) / 0.5);
            // the winner is carried on: back to the trench's place on the shelf (step 5), then to the side (step 6)
            const home = ease(clamp01(p - 3)), aside = ease(clamp01(p - TRAIT_STEP));
            const [wx, wy] = cellAt(HERO);
            const sw = W * SIDE, sh = sw * 1.25;
            PICS.forEach((pic, i) => {
                const node = cards.current[i];
                if (!node) return;
                const f = ease(clamp01(fan * 1.5 - i * 0.1));
                const isWin = i === WIN;
                let w = lerp(P.cw, cw, f), h = lerp(P.ch, ch, f);
                let x = lerp(hx, gx + (i % 3) * (cw + gap), f), yy = lerp(hy, gy + Math.floor(i / 3) * (ch + gap), f);
                // a fan on the way: each card swings out and settles square
                const rot = (i - 2.5) * 7 * Math.sin(Math.PI * f) * (i ? 1 : 0.4);
                let s = 1 - 0.04 * won, o = (i === 0 ? 1 : clamp01(f * 3)) * (1 - 0.6 * won) * (1 - gone);
                if (isWin) {
                    w = lerp(lerp(w, S.cw, home), sw, aside); h = lerp(lerp(h, S.ch, home), sh, aside);
                    x = lerp(lerp(x, wx, home), 0, aside); yy = lerp(lerp(yy, wy, home), (H - sh) / 2, aside);
                    s = 1 + 0.05 * won * (1 - home); o = clamp01(f * 3);
                }
                node.style.width = `${w.toFixed(1)}px`;
                node.style.height = `${h.toFixed(1)}px`;
                node.style.transform = `translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
                node.style.opacity = o.toFixed(3);
                node.style.visibility = o > 0 ? 'visible' : 'hidden';
                node.style.zIndex = String(isWin && won > 0 ? 20 : i === 0 ? 10 : 10 - i);
                node.style.setProperty('--ring', (isWin ? won : 0).toFixed(3));
                const tt = testTags.current[i];
                // where it ran: on from step 3; the winner drops it once it is back on the shelf
                const ti = clamp01(tests * 1.6 - i * 0.1) * (isWin ? 1 - clamp01(home * 2) : 1);
                if (tt) { tt.style.opacity = String(ti); tt.style.transform = `translateY(${((1 - ti) * 6).toFixed(1)}px)`; tt.style.display = ti > 0 ? '' : 'none'; }
                const b = bars.current[i];
                if (b) {
                    b.style.opacity = String(clamp01(tests * 4) * (1 - won));
                    b.firstChild.style.transform = `scaleX(${clamp01(tests * 1.5 - i * 0.08).toFixed(3)})`;
                }
            });
            // the garment's own card: its SKU on the shelf, then "Control" once its variations are out
            if (skuTag.current) { const o = 1 - clamp01(fan * 2.5); skuTag.current.style.opacity = String(o); skuTag.current.style.display = o > 0 ? '' : 'none'; }
            if (ctlTag.current) { const o = clamp01((fan - 0.4) * 4); ctlTag.current.style.opacity = String(o); ctlTag.current.style.display = o > 0 ? '' : 'none'; }
            if (winTag.current) { winTag.current.style.opacity = String(won); winTag.current.style.display = won > 0 ? '' : 'none'; }

            // the next round's three hundred, beside the winner
            const up = clamp01((p - (LAST - 0.6)) / 0.6);
            if (canvas.current) {
                canvas.current.style.opacity = up.toFixed(3);
                if (up > 0) {
                    const g2 = fit(Math.round(W * REST), H, grid);
                    if (g2 !== grid) { grid = g2; dirty = true; }
                    if (dirty || Math.abs(now.w - drawn) > 0.0002) { paint(canvas.current, grid, now.w, imgs); drawn = now.w; dirty = false; }
                }
            }
            if (ledTag.current) ledTag.current.style.opacity = (up * clamp01((now.w - 0.45) * 4)).toFixed(3);

            // the words rise in with the scene as it comes up the screen, so the left side is never
            // left empty beside the shelf (the owner, 12 Dec 2026: "I want the warehouse written and the
            // whole section to be there"); they are in place well before the scene pins
            if (panel.current) {
                const inn = ease(clamp01((vh * 0.62 - top) / (vh * 0.32)));
                panel.current.style.opacity = inn.toFixed(3);
                panel.current.style.transform = inn < 1 ? `translate3d(0, ${((1 - inn) * 14).toFixed(1)}px, 0)` : '';
                panel.current.style.pointerEvents = inn > 0.5 ? 'auto' : 'none';
            }
            // the way out: once the last step has held, the scene fades as the page carries on
            const out = ease(clamp01((y - (TALL - HOLD * 0.3)) / 0.7));
            if (pin.current) {
                pin.current.style.opacity = String(1 - out);
                pin.current.style.transform = out > 0 ? `translate3d(0, ${(out * vh * 0.12).toFixed(1)}px, 0)` : '';
            }
            if (si !== at.current.stop) {
                at.current.stop = si;
                setAuto(stop.trait || null);
                setPinned(null);
                if (stop.step !== at.current.step) { at.current.step = stop.step; setActive(stop.step); }
            }
        };
        raf = requestAnimationFrame(frame);
        return () => cancelAnimationFrame(raf);
    }, [reduce]);

    if (reduce) return <Still />;

    /** Scroll to a step (the traits' step: to its first trait). */
    const go = (i) => {
        const el = section.current;
        if (!el) return;
        const j = Math.max(0, Math.min(N - 1, i));
        const target = el.getBoundingClientRect().top + window.scrollY + STOPS.find((s) => s.step === j).at * window.innerHeight + 2;
        if (window.__lenis) window.__lenis.scrollTo(target, { duration: 0.6 });
        else window.scrollTo({ top: target, behavior: 'smooth' });
    };
    const onTraits = active === TRAIT_STEP;
    const shown = onTraits ? hover ?? pinned ?? auto : null;
    const trait = TRAITS.find((t) => t.id === shown);
    const mouse = (e) => e.pointerType === 'mouse';

    return (
        <section ref={section} className="ws" style={{ height: `${(TALL + 1) * 100}vh` }} aria-label="What the Warehouse keeps, step by step">
            <div ref={pin} className="ws-pin">
                <div ref={box} className="ws-box">
                    <div ref={shelf} className="ws-shelf">
                        {/* the chips can only be reached while their step is up */}
                        <div ref={chips} className="ws-chips" role="group" aria-label="Example traits" inert={onTraits ? undefined : ''}>
                            <Chips shown={shown} pinned={pinned} owned={garment} onHover={setHover} onPin={setPinned} />
                        </div>
                        <ul>
                            {GARMENTS.map((g, i) => (
                                <Cell key={g.slug} g={g} trait={trait} nodeRef={(n) => (cells.current[i] = n)}
                                    onPointerEnter={(e) => mouse(e) && setGarment(g.slug)}
                                    onPointerLeave={(e) => mouse(e) && setGarment(null)} />
                            ))}
                        </ul>
                    </div>
                    <div aria-hidden="true">
                        {PICS.map((pic, i) => (
                            <div key={i} ref={(n) => (cards.current[i] = n)} className={`ws-card ${i === WIN && trait && !has(trait, G) ? 'is-dim' : ''}`}>
                                <Picture pic={pic} />
                                <div className="img-tags">
                                    {i === 0 && <span ref={skuTag} className="img-tag">{G.sku}</span>}
                                    {i === 0 && <span ref={ctlTag} className="img-tag" style={{ display: 'none' }}>Control</span>}
                                    <span ref={(n) => (testTags.current[i] = n)} className="img-tag" style={{ display: 'none' }}>{pic.test}</span>
                                    {i === WIN && <span ref={winTag} className="img-tag" style={{ display: 'none' }}><i className="wh-dot" />Winner</span>}
                                    {i === WIN && has(trait, G) && <TraitTag trait={trait} />}
                                </div>
                                <span ref={(n) => (bars.current[i] = n)} className="ws-run" style={{ opacity: 0 }}><i /></span>
                            </div>
                        ))}
                        <canvas ref={canvas} className="ws-canvas" />
                        <span ref={ledTag} className="img-tag ws-led" style={{ opacity: 0 }}><i className="wh-dot" />Next round starts from the winner</span>
                    </div>
                </div>
                <div ref={panel} className="ws-panel" style={{ opacity: 0 }}>
                    <Trail active={active} />
                    <div aria-live="polite" className="ws-words">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.h3 key={active} className="ws-line" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: EASE }}>
                                {LINES[active]}
                            </motion.h3>
                        </AnimatePresence>
                    </div>
                    <div className="ws-nav">
                        <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous step" className="ws-btn"><Arrow back /></button>
                        <button type="button" onClick={() => go(active + 1)} disabled={active === N - 1} aria-label="Next step" className="ws-btn"><Arrow /></button>
                        <span className="t-meta ws-count">{pad2(active + 1)} / {pad2(N)}</span>
                        <span className="tag">A sample, not client data.</span>
                    </div>
                </div>
            </div>
            {/* for screen readers: the steps as a list */}
            <ol className="sr-only">{LINES.map((l) => <li key={l}>{l}</li>)}</ol>
        </section>
    );
}
