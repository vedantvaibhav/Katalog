// The opening of /loop, after offmenu.design (the owner's reference, 1 Dec 2026): the loop as a
// ring of round scenes (Scenes.jsx), twelve circles, each stage twice, round the opening words.
//
// 16 Dec 2026, the owner: "when I scroll, I don't think we should explain all the loops. It should
// just move away to the section below, so you can do some nice things on the loop image." So the
// stage-by-stage wheel (the swing out, one line a stage, the arrows, the picture handed down into
// the board) is gone. What is left:
//   on landing  the ring turns slowly on its own, and one circle at a time swells and plays its
//               scene, going round; a pointer on a circle swells and plays that one instead
//   scrolling   the ring spins on and bursts outward, every circle at its own pace, growing as it
//               goes, off the edges of the screen, the words in the middle lifting away, while the
//               board comes up from below. A short hold (HOLD), and the burst runs on as the page moves on.
// As before, the scroll only sets a target and the ring glides to it on its own clock (an
// exponential ease, time constant 0.45 s). The board no longer takes a picture from the wheel
// (hand.el stays null), so its control simply appears in place.
//
// Reduced motion gets the six stages as a still grid.
import { useEffect, useRef } from 'react';
import { useStill } from './fx.jsx';
import { Scene } from './Scenes.jsx';
import { usePics } from './pics.js';
import { hand } from './hand.js';

// The words follow the owner's positioning (2 Dec 2026): the brand's own pictures are the control,
// respected; we make variations, test them against it, and one ships only if it beats it. Never
// say a catalog is bad, tired or worse than anyone's.
const STAGES = [
    'Send us one product and the photos it sells with.',
    'We set one goal: more sales, or more eyeballs.',
    'Sloosh makes new takes on your photo.',
    'Two AI checks and a real person sign off on each one.',
    'Each take goes live against your photo.',
    'The Warehouse remembers what won. The loop goes again.'
];
const N = STAGES.length;
/** Each stage's scene sits twice round the ring (stage i at i and i + N), so one step is one circle. */
const DOTS = N * 2;
const GAP = (Math.PI * 2) / DOTS;
/** A scene is drawn in a box this wide (Scenes.jsx) and scaled to its circle. */
const BOX = 400;

/** How long the ring is held, in viewport heights, and how much scrolling the burst takes: it runs
 * on past the hold, so the ring is still bursting as the page carries it off and the board comes up. */
const HOLD = 0.3, EXIT = 1.05;
/** How quickly the ring catches up with its target: the time constant of the ease, in seconds
 * (offmenu.design's, measured: ~0.45). */
const TAU = 0.45;
/** The ring's own turn, radians a second, and how long each circle holds the light, seconds. */
const DRIFT = 0.06, BEAT = 2.4;
/** How far out each circle bursts, in ring radii: each its own, so the ring opens unevenly. */
const BURST = Array.from({ length: DOTS }, (_, i) => 2.4 + ((i * 7) % 5) * 0.32);

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.max(0, Math.min(1, t));

/** The ring, for a viewport and the height of the top bar above the scene: it fits, circles and
 * all, in the height left under the top bar on landing, 12px clear. */
function layout(vw, vh, bar) {
    const room = Math.max(220, vh - bar - 24);
    if (vw < 768) return { r1: Math.min(vw * 0.395, (room - 50) / 2), dot1: 50 };
    const dot1 = Math.max(56, Math.min(108, room * 0.15));
    return { r1: Math.min(Math.min(vw, vh) * 0.37, (room - dot1) / 2), dot1 };
}

function Still() {
    const pics = usePics();
    return (
        <section className="wrap section" aria-label="The loop, stage by stage" style={pics}>
            <p className="t-meta lp-still-k">The loop</p>
            <div className="intro">
                <h1 className="intro-h hd-xl">Send one product.<br />We keep testing.</h1>
                <p className="intro-p t-body">What you run today is the control. Everything we make has to beat it.</p>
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

export function Wheel() {
    const reduce = useStill();
    const pics = usePics();
    const section = useRef(null);
    const stage = useRef(null);
    const items = useRef([]);
    const centre = useRef(null);
    /** The circle under the pointer, if any: it takes the light from the one going round. */
    const hover = useRef(-1);

    useEffect(() => {
        if (reduce) return;
        hand.el = null;     // nothing is handed down to the board any more
        let raf = 0, last = 0;
        // where the ring is now: its own turn, how far it has burst (0 a ring, 1 gone), its middle
        const now = { spin: 0, e: 0, mid: 0, live: false, clock: 0 };
        // each circle: how swollen it is (0..1), and what it was last given
        const put = Array.from({ length: DOTS }, () => ({ up: 0, shown: null, live: false, op: -1 }));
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
            if (top > vh || top < -(HOLD + 1.1) * vh) { now.live = false; return; }
            const y = Math.max(0, -top) / vh;
            const bar = Math.max(0, top + window.scrollY);
            const mid = (vh - Math.max(0, top)) / 2;
            const k = now.live ? 1 - Math.exp(-dt / TAU) : 1;
            now.e += (clamp01(y / EXIT) - now.e) * k;
            now.mid += (mid - now.mid) * k;
            now.live = true;
            // the ring's own turn, a little faster while it bursts
            now.spin += dt * DRIFT * (1 + now.e * 6);
            now.clock += dt;
            const e = now.e, eb = e * e * (3 - 2 * e);
            const L = layout(vw, vh, bar);
            const rot = Math.PI * 0.45 + now.spin + eb * Math.PI * 0.6;
            const cx = vw / 2, cy = now.mid;
            // which circle has the light: the one under the pointer, or the next one round every BEAT
            const lit = e > 0.15 ? -1 : hover.current >= 0 ? hover.current : Math.floor(now.clock / BEAT) % DOTS;
            const ku = 1 - Math.exp(-dt / 0.35);
            for (let i = 0; i < DOTS; i++) {
                const node = items.current[i], was = put[i];
                if (!node) continue;
                was.up += ((i === lit ? 1 : 0) - was.up) * (now.live ? ku : 1);
                const a = rot - i * GAP;
                const R = L.r1 * (1 + eb * (BURST[i] - 1));
                const size = L.dot1 * (1 + was.up * 0.42) * (1 + eb * 1.6);
                const x = cx + R * Math.cos(a), yy = cy + R * Math.sin(a);
                const op = 1 - clamp01((e - 0.6) / 0.4);
                const shown = op > 0.004 && x + size / 2 > -8 && x - size / 2 < vw + 8 && yy + size / 2 > -8 && yy - size / 2 < vh + 8;
                if (shown !== was.shown) { node.style.visibility = shown ? 'visible' : 'hidden'; was.shown = shown; }
                if (!shown) continue;
                node.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px, ${(yy - size / 2).toFixed(1)}px, 0)`;
                node.style.width = node.style.height = `${size.toFixed(1)}px`;
                node.style.zIndex = String(Math.round(was.up * 10));
                if (node.firstChild) node.firstChild.style.transform = `scale(${(size / BOX).toFixed(4)})`;
                if (Math.abs(op - was.op) > 0.003) { node.style.opacity = op.toFixed(3); was.op = op; }
                // the lit circle plays its scene; the rest are stills
                const live = was.up > 0.5;
                if (live !== was.live) { node.classList.toggle('is-live', live); was.live = live; }
            }
            // the words in the middle of the ring lift away as it bursts
            if (centre.current) {
                const c = centre.current.style, inside = (L.r1 - L.dot1 * 0.71) * 2;
                const wide = Math.round(Math.min(300, inside * 0.84));
                c.opacity = String(1 - clamp01(e * 2.4));
                c.filter = e > 0.02 ? `blur(${(e * 10).toFixed(1)}px)` : '';
                const ty = now.mid - e * 60;
                if (Math.abs(ty - words.top) > 0.3) { c.top = `${ty.toFixed(1)}px`; words.top = ty; }
                if (wide !== words.width) { c.width = `${wide}px`; centre.current.classList.toggle('is-tight', inside < 200); words.width = wide; }
            }
        };
        raf = requestAnimationFrame(frame);
        return () => cancelAnimationFrame(raf);
    }, [reduce]);

    if (reduce) return <Still />;

    return (
        <section ref={section} className="relative" style={{ height: `${(HOLD + 1) * 100}vh` }} aria-label="The loop">
            <div ref={stage} className="sticky top-0 h-[100svh] overflow-hidden" style={pics}>
                {/* the opening words, small, in the middle of the ring */}
                <div ref={centre} className="lp-wheel-centre">
                    <p className="lp-wheel-k">The loop</p>
                    <h1 className="lp-wheel-h">Send one product. We keep testing.</h1>
                    <p className="lp-wheel-p">What you run today is the control. Everything we make has to beat it.</p>
                </div>
                <ol className="m-0 list-none p-0" aria-hidden="true">
                    {Array.from({ length: DOTS }, (_, i) => (
                        <li key={i} ref={(n) => (items.current[i] = n)} className="lp-dot lp-ring-dot absolute left-0 top-0 will-change-transform" style={{ width: 0, height: 0 }}
                            onPointerEnter={(ev) => { if (ev.pointerType === 'mouse') hover.current = i; }}
                            onPointerLeave={() => { if (hover.current === i) hover.current = -1; }}>
                            <Scene i={i % N} />
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
