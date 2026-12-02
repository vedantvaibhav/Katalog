// The opening of /loop, after offmenu.design (the owner's reference, 1 Dec 2026): the loop as a
// wheel. Six stages tell the whole idea (one product, a goal, the pictures, the checks, the test,
// the memory), each a round scene and ONE line (the owner, 2 Dec 2026: "only one text per stage").
//
// 1 The ring. The scenes sit twice round a ring, the opening words small in its centre ("bring
//   back the text in the centre, and the whole loop goes all around it"), and the ring turns as
//   you scroll. Each circle is a still of its stage (Scenes.jsx). The ring is sized and placed so
//   that all twelve circles are inside the screen on landing, under the top bar ("all the items
//   visible properly"): it sits in the middle of what is left under the bar, and settles to the
//   middle of the screen once the bar has scrolled away.
// 2 The six stages. The ring swings out into a wheel far bigger than the screen, its middle off to
//   the right, so one stage at a time sits right of centre, big and playing its scene, while its
//   line sits on the left, clear of every circle: the neighbours pass above and below on the right
//   only. Arrows under the line step through. On phones the circle is above and the line below it.
// 3 The hand-over. Once the last stage has held, one picture, the winner on the last scene's
//   shelf, leaves it and goes down the page into the board, where it is the control the board
//   starts from (hand.js; Board.jsx draws the picture). The line and the other circles fade; the
//   circle itself stays and leaves with the page.
//
// As on offmenu.design, the wheel does not follow the scroll one-to-one. Where the page is
// scrolled to sets a target (a turn of the ring, how far it has swung out, which stage is in
// place, how far the picture has gone), and the wheel glides to it on its own clock: an
// exponential ease, time constant 0.45 s. So each stage holds while you scroll, then slides.
//
// Reduced motion gets the six stages as a still grid.
import { useEffect, useRef, useState } from 'react';
import { useStill } from './fx.jsx';
import { Scene } from './Scenes.jsx';
import { usePics } from './pics.js';
import { hand } from './hand.js';

// The words follow the owner's positioning (2 Dec 2026): the brand's own pictures are the control,
// respected; we make variations, test them against it, and one ships only if it beats it. Never
// say a catalog is bad, tired or worse than anyone's.
const STAGES = [
    'Send us one product, and the pictures it sells with.',
    'We set one goal: more sales, or more eyeballs.',
    'Sloosh makes variations of your control.',
    'Two AI checks and a person approve every one.',
    'Each variation goes live against your control.',
    'The Warehouse remembers what won. The loop goes again.'
];
const N = STAGES.length;
/** Each stage's scene sits twice round the ring (stage i at i and i + N), so one step is one circle. */
const DOTS = N * 2;
const GAP = (Math.PI * 2) / DOTS;
/** A scene is drawn in a box this wide (Scenes.jsx) and scaled to its circle. */
const BOX = 400;

// The scroll, in viewport heights: the ring turning, the swing out, one stage a step, the last
// stage's hold, then the picture's way down into the board (all of it while the scene is still held)
const RING = 1.1, SWING = 0.7, STEP = 0.7, HOLD = 0.45, DROP = 0.65;
/** How quickly the wheel catches up with its target: the time constant of the ease, in seconds
 * (offmenu.design's, measured: ~0.45). */
const TAU = 0.45;
const LAST = RING + SWING + (N - 1) * STEP;
const TALL = LAST + HOLD + DROP;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.max(0, Math.min(1, t));
/** The angle between two angles, -PI..PI. */
const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Where things go, for a viewport and the height of the top bar above the scene: the ring
 * (phase 1), the wheel (phase 2), the words. */
function layout(vw, vh, bar) {
    const small = vw < 768;     // Tailwind's md, so the ring and its words switch layout together
    // the ring, circles and all, fits the height left under the top bar on landing, 12px clear
    const room = Math.max(220, vh - bar - 24);
    if (small) {
        // (small circles on a wide ring, so the words have the most room the screen's width allows)
        const r1 = Math.min(vw * 0.395, (room - 50) / 2);
        const big = Math.min(vw * 0.62, vh * 0.34);
        // the circle and the words under it (about 270px) sit as one block in the middle of the screen
        const ay = Math.max(20, (vh - (big + 18 + 270)) / 2) + big / 2;
        return { small, r1, dot1: 50, big1: 60, r2: vh * 0.78, ax: vw / 2, ay, dot2: Math.min(112, vh * 0.15), big, textTop: ay + big / 2 + 18 };
    }
    // the stage in place sits right of centre (its middle at 66% of the width) and the wheel's middle
    // further right still, so the neighbours pass above and below it on the right only; the line
    // sits on the left (columns 1-5), clear of every circle
    const big = Math.min(vh * 0.6, vw * 0.36, 560);
    const dot1 = Math.max(56, Math.min(108, room * 0.15));
    const r1 = Math.min(Math.min(vw, vh) * 0.37, (room - dot1) / 2);
    return { small, r1, dot1, big1: Math.min(132, dot1 * 1.22), r2: vh * 1.05, ax: vw * 0.66, ay: vh / 2, dot2: Math.min(280, vh * 0.32), big };
}

function Still() {
    const pics = usePics();
    return (
        <section className="wrap section" aria-label="The CRO loop, stage by stage" style={pics}>
            <p className="t-meta lp-still-k">The CRO loop</p>
            <div className="intro">
                <h1 className="intro-h hd-xl">One product.<br />Unlimited catalogs.</h1>
                <p className="intro-p t-body">Your pictures are the control. The loop tests variations against them.</p>
            </div>
            <ol className="lp-mt-12 grid grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 md:grid-cols-3">
                {STAGES.map((line, i) => (
                    <li key={i}>
                        <div className="lp-dot lp-dot-still" aria-hidden="true"><Scene i={i} k={0.5} /></div>
                        <p className="t-meta mt-4">{String(i + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}</p>
                        <p className="t-card mt-1 max-w-[24ch]">{line}</p>
                    </li>
                ))}
            </ol>
        </section>
    );
}

const Arrow = ({ back }) => (
    <svg width="15" height="13" viewBox="0 0 16 14" aria-hidden="true">
        <path d={back ? 'M15 7H1M6 2L1 7L6 12' : 'M1 7H15M10 2L15 7L10 12'} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export function Wheel() {
    const reduce = useStill();
    const pics = usePics();
    const section = useRef(null);
    const stage = useRef(null);
    const items = useRef([]);
    const centre = useRef(null);
    const panel = useRef(null);
    const [active, setActive] = useState(0);
    const activeRef = useRef(0);

    useEffect(() => {
        if (reduce) return;
        let raf = 0, last = 0;
        // where the wheel is now: its turn, how far it has swung out (0 a ring, 1 a great wheel),
        // how far the picture has gone into the board (0 on the shelf, 1 there), and the ring's height
        const now = { rot: 0, swing: 0, out: 0, mid: 0, live: false };
        // what each circle was last given, so a frame only writes what has changed
        const put = Array.from({ length: DOTS }, () => ({ shown: null, live: false, given: false, op: -1 }));
        const words = { top: -1, width: -1 };
        const frame = (t) => {
            raf = requestAnimationFrame(frame);
            const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
            last = t;
            const el = section.current, box = stage.current;
            if (!el || !box) return;
            const vw = window.innerWidth;
            const top = el.getBoundingClientRect().top;
            const vh = box.offsetHeight || window.innerHeight;
            // off screen: before the wheel the picture is on its shelf, after it in the board
            if (top > vh || top < -(TALL + 1.1) * vh) { now.live = false; hand.p = top > vh ? 0 : 1; hand.el = null; return; }
            const y = Math.max(0, -top) / vh;                     // how far in, in viewport heights
            const bar = Math.max(0, top + window.scrollY);        // the top bar's height: what is above the scene on landing

            // the target: slowly round the ring, held through the swing, then one stage a step
            let rot;
            if (y < RING) rot = Math.PI - 0.55 * Math.PI * (1 - y / RING);
            else if (y < RING + SWING) rot = Math.PI;
            else rot = Math.PI + Math.max(0, Math.min(N - 1, Math.round((y - RING - SWING) / STEP))) * GAP;
            const swing = ease(clamp01((y - RING) / SWING));
            const out = clamp01((y - LAST - HOLD) / (DROP * 0.9));
            // the ring's middle: the middle of what shows of the scene (under the top bar on landing,
            // the whole screen once the bar has gone)
            const mid = (vh - Math.max(0, top)) / 2;
            // the wheel glides there on its own clock (and jumps there when it first comes on screen)
            const k = now.live ? 1 - Math.exp(-dt / TAU) : 1;
            now.rot += (rot - now.rot) * k;
            now.swing += (swing - now.swing) * k;
            now.out += (out - now.out) * k;
            now.mid += (mid - now.mid) * k;
            now.live = true;
            rot = now.rot;
            // the swing: from a ring round the middle to a great wheel whose stage in place sits at
            // (ax, ay), its middle off to the right
            const s = now.swing, o = now.out;
            const L = layout(vw, vh, bar);
            const R = lerp(L.r1, L.r2, s);
            const cx = lerp(vw / 2, L.ax + L.r2, s);
            const cy = lerp(now.mid, L.ay, s);
            const dot = lerp(L.dot1, L.dot2, s);
            const big = lerp(L.big1, L.big, s);

            let nearest = 0, best = 9;
            for (let i = 0; i < DOTS; i++) {
                const off = Math.abs(diff(rot - i * GAP, Math.PI));
                if (off < best) { best = off; nearest = i; }
            }
            // the way out: the other circles and the line go, and the winner leaves the last scene's
            // shelf for the board (Board.jsx draws it from there on: hand.js)
            const sixth = nearest % N === N - 1 && s > 0.9;
            hand.p = sixth ? o : 0;
            hand.el = sixth ? (items.current[nearest]?.querySelector('.sc6-win') ?? null) : null;
            for (let i = 0; i < DOTS; i++) {
                const node = items.current[i], was = put[i];
                if (!node) continue;
                const a = rot - i * GAP;
                const near = Math.max(0, 1 - Math.abs(diff(a, Math.PI)) / GAP);
                const size = lerp(dot, big, near * near * (3 - 2 * near));
                const x = cx + R * Math.cos(a), yy = cy + R * Math.sin(a);
                const op = i === nearest ? 1 : 1 - clamp01(o * 12);
                // a circle off the screen, or faded out, is left alone
                const shown = op > 0.004 && x + size / 2 > -8 && x - size / 2 < vw + 8 && yy + size / 2 > -8 && yy - size / 2 < vh + 8;
                if (shown !== was.shown) { node.style.visibility = shown ? 'visible' : 'hidden'; was.shown = shown; }
                if (!shown) continue;
                node.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px, ${(yy - size / 2).toFixed(1)}px, 0)`;
                node.style.width = node.style.height = `${size.toFixed(1)}px`;
                node.style.zIndex = String(Math.round(near * 10));
                if (node.firstChild) node.firstChild.style.transform = `scale(${(size / BOX).toFixed(4)})`;
                if (Math.abs(op - was.op) > 0.003) { node.style.opacity = op.toFixed(3); was.op = op; }
                // only the circle in place plays its scene; the rest are stills
                const given = i === nearest && sixth && o > 0.003;
                const live = i === nearest && near > 0.6 && s > 0.6 && !given;
                if (live !== was.live) { node.classList.toggle('is-live', live); was.live = live; }
                // the shelf's winner has left for the board
                if (given !== was.given) { node.classList.toggle('is-given', given); was.given = given; }
            }
            // the words in the middle of the ring (no wider than the ring's inside) go as the wheel
            // swings out; the stage's line and arrows come, and go again as the picture leaves
            if (centre.current) {
                const c = centre.current.style, inside = (L.r1 - L.big1 / 2) * 2;
                const wide = Math.round(Math.min(300, inside * 0.84));
                c.opacity = String(1 - clamp01(s * 2.2));
                if (Math.abs(now.mid - words.top) > 0.3) { c.top = `${now.mid.toFixed(1)}px`; words.top = now.mid; }
                if (wide !== words.width) { c.width = `${wide}px`; centre.current.classList.toggle('is-tight', inside < 200); words.width = wide; }
            }
            const settled = clamp01((s - 0.7) / 0.3) * (1 - clamp01((o - 0.02) * 9));
            if (panel.current) {
                const p = panel.current.style;
                p.opacity = String(settled);
                p.pointerEvents = settled > 0.5 ? 'auto' : 'none';
                p.transform = `translate3d(0, ${((1 - settled) * 16).toFixed(1)}px, 0)`;
                if (L.small) p.top = `${L.textTop.toFixed(0)}px`;
                else p.top = '';
            }
            const st = nearest % N;
            if (st !== activeRef.current) { activeRef.current = st; setActive(st); }
        };
        raf = requestAnimationFrame(frame);
        return () => cancelAnimationFrame(raf);
    }, [reduce]);

    if (reduce) return <Still />;

    /** Scroll to a stage, in the wheel's last part. */
    const go = (i) => {
        const el = section.current;
        if (!el) return;
        const j = Math.max(0, Math.min(N - 1, i));
        const target = el.getBoundingClientRect().top + window.scrollY + (RING + SWING + j * STEP) * window.innerHeight + 2;
        if (window.__lenis) window.__lenis.scrollTo(target, { duration: 0.6 });
        else window.scrollTo({ top: target, behavior: 'smooth' });
    };
    const btn = 'grid h-11 w-11 place-items-center rounded-full bg-ink text-white transition-opacity duration-200 disabled:opacity-25';

    return (
        <section ref={section} className="relative" style={{ height: `${(TALL + 1) * 100}vh` }} aria-label="The CRO loop, stage by stage">
            <div ref={stage} className="sticky top-0 h-[100svh] overflow-hidden" style={pics}>
                {/* the opening words, small, in the middle of the ring */}
                <div ref={centre} className="lp-wheel-centre">
                    <p className="lp-wheel-k">The CRO loop</p>
                    <h1 className="lp-wheel-h">One product. Unlimited catalogs.</h1>
                    <p className="lp-wheel-p">Your pictures are the control. The loop tests variations against them.</p>
                </div>
                <ol className="m-0 list-none p-0" aria-hidden="true">
                    {Array.from({ length: DOTS }, (_, i) => (
                        <li key={i} ref={(n) => (items.current[i] = n)} className="lp-dot absolute left-0 top-0 will-change-transform" style={{ width: 0, height: 0 }}>
                            <Scene i={i % N} />
                        </li>
                    ))}
                </ol>
                {/* the stage's line: on the left in columns 1-5 on desktop, under the circle on phones (white behind, since circles pass under) */}
                <div ref={panel} style={{ opacity: 0 }}
                    className="absolute z-20 max-[759px]:inset-x-0 max-[759px]:bottom-0 max-[759px]:bg-white max-[759px]:px-[var(--edge)] max-[759px]:pb-6 max-[759px]:pt-2 min-[760px]:left-[var(--edge)] min-[760px]:top-0 min-[760px]:flex min-[760px]:h-full min-[760px]:w-[min(600px,calc((100vw-2*var(--edge))*5/12))] min-[760px]:flex-col min-[760px]:justify-center">
                    <div aria-live="polite" className="min-h-[130px] md:min-h-[136px]">
                        {/* keyed, so each stage's words fade up afresh (a CSS fade: it cannot be left half done however fast the stages go by) */}
                        <div key={active} className="lp-swap">
                            <p className="t-meta">{String(active + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}</p>
                            <h2 className="lp-wheel-line">{STAGES[active]}</h2>
                        </div>
                    </div>
                    <div className="mt-6 flex gap-2 md:mt-8">
                        <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous stage" className={btn}><Arrow back /></button>
                        <button type="button" onClick={() => go(active + 1)} disabled={active === N - 1} aria-label="Next stage" className={btn}><Arrow /></button>
                    </div>
                </div>
            </div>
            {/* for screen readers: the stages as a list */}
            <ol className="sr-only">{STAGES.map((line, i) => <li key={i}>{line}</li>)}</ol>
        </section>
    );
}
