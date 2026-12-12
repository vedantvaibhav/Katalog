// The heart of /loop, held on screen while you scroll, straight after the wheel. It opens on ONE
// picture, the control, in the middle of the board, with the headline under it ("Your photo.
// Hundreds of takes."): the winner that left the wheel's last scene (hand.js) comes down
// the page as the board comes up and lands there, never crossing the words, which sit under the
// board. Then, as you scroll, the words under the board change step by step: three variations
// appear beside the control; the four go to their places and the board grows out of them to three
// hundred (the count climbing, the one orange thing); it thins out, 300 → 40 → 8 → 1, until one
// variation is left and steps forward, the grid behind it blurring away so it stands alone (the
// owner, 2 Dec 2026: "when the image is in the center, let's have [the headline] below, and then
// when I scroll, the text changes"; "remove the grid from behind, like blur it away").
//
// One below the other: the board on top, wide and centred, and under it, centred, the words: the
// headline first, then for each step the count and ONE line as a pair, the count right beside its
// line (the owner found them "very disconnected" apart). The words have a fixed height and the
// board takes what is left of the screen, so words never sit on a tile. The board is 25 x 12 tiles
// on wide screens and 20 x 15 on phones (tiles.js, GRIDS).
//
// As in Wheel.jsx, the scroll only sets a target (how far the control has come, the variations
// out, how far the board has grown, which cut is on) and the board glides to it on its own clock:
// an exponential ease, time constant 0.45 s. The 300 tiles are drawn on one canvas (painter.js)
// from three numbers: n tiles shown, s the cut, w the winner's step forward. The first four
// pictures and the winner are elements of their own: a frame with one of the nine looks in it as
// an <img> that covers it (pics.js), 10px corners while big, square once on the grid.
//
// Reduced motion gets a still: the headline, the full board and, under it, the steps as cells.
import { useEffect, useMemo, useRef, useState } from 'react';
import { board, cellRect, GRIDS, SEED_LOOKS, WIN_LOOK, LEVELS } from './tiles.js';
import { painter } from './painter.js';
import { useStill } from './fx.jsx';
import { useLooks } from './pics.js';
import { hand, DROP } from './hand.js';

// what the words say: the headline first, then for each step the count and one line
// (the owner's positioning, 2 Dec 2026: the brand's pictures are the control, we test variations
// against it, and one ships only if it beats it)
const HEAD = 'Your photo. Hundreds of takes.';
const STEPS = [
    { line: HEAD },
    { n: 3, line: 'Make three takes on it.' },
    { n: LEVELS[0], line: 'Then a few hundred.' },
    { n: 40, line: 'Two AI checks and a person pass forty.' },
    { n: 8, line: 'Eight go live against your photo.' },
    { n: 1, line: 'One beats it. That one ships.' }
];

// the scroll, in viewport heights: the control alone, the three variations beside it, the board
// growing, a pause, then one cut a step
const ALONE = 0.55, THREE = 0.6, GROW = 1.3, PAUSE = 0.35, STEP = 0.7, END = 0.75;
const GROW0 = ALONE + THREE;
const FUN0 = GROW0 + GROW + PAUSE;
const TALL = FUN0 + 3 * STEP + END;
const TAU = 0.45;
/** The picture coming down from the wheel: it lands with a fifth of its way still to scroll, on a quicker clock. */
const LAND = 0.8, TAU_HAND = 0.26;
const GAP = 2;

const clamp01 = (t) => Math.max(0, Math.min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Between two boxes ({ x, y, w, h }). */
const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
/** The count between two cuts, on a log scale so 300 → 40 does not race past the small numbers. */
const between = (a, b, f) => Math.round(Math.exp(lerp(Math.log(a), Math.log(b), f)));

/** Wide screens get the broad board, phones the nearly square one (the same line as loop.css's). */
function useWide() {
    const q = '(min-width: 760px)';
    const [wide, setWide] = useState(() => typeof matchMedia === 'undefined' || matchMedia(q).matches);
    useEffect(() => {
        const m = matchMedia(q);
        const on = () => setWide(m.matches);
        on();
        m.addEventListener('change', on);
        return () => m.removeEventListener('change', on);
    }, []);
    return wide;
}

/** The board's canvas, drawn once: the still. */
function StillBoard({ B }) {
    const ref = useRef(null);
    useEffect(() => {
        const cv = ref.current;
        if (!cv) return;
        let p;
        const paint = () => p.draw({ n: 300, s: 0, w: 0, seeds: true });
        p = painter(cv, B, GAP, paint);
        const ro = new ResizeObserver(([e]) => { p.resize(e.contentRect.width, e.contentRect.height); paint(); });
        ro.observe(cv.parentElement);
        return () => { ro.disconnect(); p.stop(); };
    }, [B]);
    return <canvas ref={ref} className="lp-canvas" />;
}

function Still({ B }) {
    return (
        <section className="wrap section" aria-labelledby="board-h">
            <div className="intro">
                <h2 id="board-h" className="intro-h hd-xl lp-compete-h">{HEAD}</h2>
            </div>
            <div className="lp-still lp-mt-12">
                <div className="lp-board" aria-hidden="true"><StillBoard B={B} /></div>
                <ol className="lp-cuts hairgrid">
                    {STEPS.slice(1).map((s, i) => (
                        <li key={i} className="lp-cut">
                            <span className="lp-count-sm">{s.n}</span>
                            <span className="t-card">{s.line}</span>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

export function Board() {
    const reduce = useStill();
    const looks = useLooks();
    const wide = useWide();
    const B = useMemo(() => board(wide ? GRIDS.wide : GRIDS.tall), [wide]);
    const { seeds, seedAt, winner, cols, rows } = B;
    const section = useRef(null);
    const boardRef = useRef(null);
    const canvasRef = useRef(null);
    const seedRefs = useRef([]);
    const countRef = useRef(null);
    const winRef = useRef(null);
    const tagRef = useRef(null);
    const ctrlTagRef = useRef(null);
    const [step, setStep] = useState(0);
    const stepRef = useRef(0);

    useEffect(() => {
        if (reduce) return;
        let raf = 0, last = 0;
        // where the board is now: p the control's way here from the wheel's shelf (0 there, 1 here),
        // v the three variations out, g grown, s the cut, w the winner forward
        const now = { p: 0, v: 0, g: 0, s: 0, w: 0, live: false };
        const put = { n: -1, s: -1, w: -1, count: -1, away: -1, parked: false };
        let W = 0, H = 0;
        const paint = painter(canvasRef.current, B, GAP, () => { put.n = -1; });
        const ro = new ResizeObserver(([e]) => { W = e.contentRect.width; H = e.contentRect.height; paint.resize(W, H); put.n = -1; });
        if (boardRef.current) ro.observe(boardRef.current);

        const frame = (t) => {
            raf = requestAnimationFrame(frame);
            const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
            last = t;
            const el = section.current, bd = boardRef.current, cv = canvasRef.current;
            if (!el || !bd || !W) return;
            const vh = window.innerHeight;
            const top = el.getBoundingClientRect().top;
            // the control sets off from the wheel's shelf DROP before the wheel lets go, and the
            // board then has a screen's height to come up: that whole stretch is its way here
            const way = (1 + DROP) * vh;
            // off screen: before that stretch the picture is still on its shelf, after the board it is here
            if (top > way + 60 || top < -(TALL + 1) * vh) {
                if (top > 0 && !put.parked && seedRefs.current[0]) { seedRefs.current[0].style.opacity = '0'; put.parked = true; }
                hand.p = top > 0 ? 0 : 1;
                now.live = false;
                return;
            }
            put.parked = false;
            const y = Math.max(0, -top) / vh;

            // the targets: the three come out one stretch in; growth follows the scroll; the cuts come
            // one per stretch; the winner steps forward once the last cut has landed
            const vT = y >= ALONE ? 1 : 0;
            const gT = clamp01((y - GROW0) / GROW);
            const sT = y < FUN0 ? 0 : Math.min(3, Math.floor((y - FUN0) / STEP) + 1);
            const wT = sT === 3 && now.s > 2.9 ? 1 : 0;
            const k = now.live ? 1 - Math.exp(-dt / TAU) : 1;
            now.p += (clamp01((1 - top / way) / LAND) - now.p) * (now.live ? 1 - Math.exp(-dt / TAU_HAND) : 1);
            now.v += (vT - now.v) * k;
            now.g += (gT - now.g) * k;
            now.s += (sT - now.s) * k;
            now.w += (wT - now.w) * (now.live ? 1 - Math.exp(-dt / (TAU * 1.2)) : 1);
            now.live = true;
            const { p, v, g, s, w } = now;
            hand.p = p;
            const flying = p < 0.999 && hand.el;

            // the board: how many tiles are out, which cut, how far the winner has stepped forward
            const n = g < 0.002 ? 0 : 4 + 296 * g;
            if (Math.abs(n - put.n) > 0.05 || Math.abs(s - put.s) > 0.002 || Math.abs(w - put.w) > 0.002) {
                paint.draw({ n, s, w });
                put.n = n; put.s = s; put.w = w;
            }
            // as the winner steps forward the grid behind it blurs away, so the winner stands alone
            const we = ease(clamp01(w));
            if (cv && Math.abs(we - put.away) > 0.002) {
                cv.style.opacity = (1 - we).toFixed(3);
                cv.style.filter = we > 0.004 ? `blur(${(we * 22).toFixed(1)}px)` : '';
                put.away = we;
            }

            // the count: 3, up with the board, then down through the cuts (the headline has none)
            let count;
            if (s >= 0.004) { const i = Math.min(2, Math.floor(s)); count = between(LEVELS[i], LEVELS[i + 1], s - i); }
            else count = Math.round(3 + (LEVELS[0] - 3) * g);
            if (count !== put.count && countRef.current) { countRef.current.textContent = String(count); put.count = count; }

            // the first four. The control: alone and big, then first of a row of four as the three
            // variations come out beside it; then all four glide to their cells as the board grows
            const ev = ease(clamp01(v)), eg = ease(clamp01(g / 0.55));
            const oneH = Math.min(H * 0.84, W * 0.62 * 1.25), one = { x: (W - oneH * 0.8) / 2, y: (H - oneH) / 2, w: oneH * 0.8, h: oneH };
            const bw = Math.min(W * 0.2, H * 0.74 * 0.8), bh = bw * 1.25, bg = bw * 0.06;
            const x0 = (W - (4 * bw + 3 * bg)) / 2, y0 = (H - bh) / 2;
            seeds.forEach((sd, j) => {
                const node = seedRefs.current[j];
                if (!node) return;
                const [r, c] = seedAt[j];
                const row = { x: x0 + j * (bw + bg), y: y0, w: bw, h: bh };
                let box = mix(j === 0 ? mix(one, row, ev) : row, cellRect(r, c, W, H, GAP, cols, rows), eg);
                let alpha = clamp01(1 + (sd.k - s) * 2.5), lift = 0;
                if (j === 0) {
                    // on its way down from the wheel's shelf: its middle between where the shelf's
                    // picture is and here; it grows late, so it is never large while still low on the screen
                    if (flying) {
                        const from = hand.el.getBoundingClientRect(), to = bd.getBoundingClientRect();
                        const bw2 = lerp(from.width, box.w, p * p), bh2 = lerp(from.height, box.h, p * p);
                        const cx = lerp(from.left + from.width / 2 - to.left, box.x + box.w / 2, p), cy = lerp(from.top + from.height / 2 - to.top, box.y + box.h / 2, p);
                        box = { x: cx - bw2 / 2, y: cy - bh2 / 2, w: bw2, h: bh2 };
                    }
                    if (p <= 0.003) alpha = 0;
                } else {
                    // a variation comes out a little after the one before it
                    const a = ease(clamp01(v * 2.4 - (j - 1) * 0.45));
                    alpha *= a; lift = (1 - a) * 14;
                }
                node.style.transform = `translate3d(${box.x.toFixed(1)}px, ${(box.y + lift).toFixed(1)}px, 0)`;
                node.style.width = `${box.w.toFixed(1)}px`;
                node.style.height = `${box.h.toFixed(1)}px`;
                node.style.opacity = alpha.toFixed(3);
                // one corner: 10px (less only while it is as small as the shelf's picture), square once a tile on the grid
                node.style.borderRadius = `${lerp(Math.min(10, box.w * 0.15), 0, eg).toFixed(1)}px`;
            });
            // its tag says which of the four it is, until they go to their cells (a phone's row is too narrow for a tag: there it goes as the three come out)
            if (ctrlTagRef.current) ctrlTagRef.current.style.opacity = (clamp01((p - 0.94) / 0.06) * (1 - (bw >= 120 ? clamp01(g * 10) : clamp01(v * 3)))).toFixed(3);
            // the winner, a variation: from its cell it steps forward to the middle of the board
            const big = Math.min(H * 0.94, W * 0.94 * 1.25);
            if (winRef.current) {
                const box = mix(cellRect(winner.r, winner.c, W, H, GAP, cols, rows), { x: (W - big * 0.8) / 2, y: (H - big) / 2, w: big * 0.8, h: big }, we), wn = winRef.current.style;
                wn.transform = `translate3d(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px, 0)`;
                wn.width = `${box.w.toFixed(1)}px`;
                wn.height = `${box.h.toFixed(1)}px`;
                wn.opacity = w > 0.002 ? '1' : '0';
                wn.borderRadius = `${lerp(0, 10, we).toFixed(1)}px`;
            }
            if (tagRef.current) tagRef.current.style.opacity = clamp01((w - 0.6) / 0.4).toFixed(3);

            // the words: from where the board is, so the two always agree
            const st = s > 2.5 ? 5 : s > 1.5 ? 4 : s > 0.5 ? 3 : g > 0.04 ? 2 : v > 0.5 ? 1 : 0;
            if (st !== stepRef.current) { stepRef.current = st; setStep(st); }
        };
        raf = requestAnimationFrame(frame);
        return () => { cancelAnimationFrame(raf); ro.disconnect(); paint.stop(); };
    }, [reduce, B, seeds, seedAt, winner, cols, rows]);

    if (reduce) return <Still B={B} />;

    const S = STEPS[step];
    // a frame and, covering it, its picture
    const pic = (i) => (looks ? <img src={looks[i]} alt="" draggable="false" /> : null);

    return (
        <section ref={section} className="relative" style={{ height: `${(TALL + 1) * 100}vh` }} aria-label="Your photo, hundreds of takes, down to one">
            <div className="lp-held lp-fit">
                <div className="lp-stack">
                    <div ref={boardRef} className="lp-board" aria-hidden="true">
                        <canvas ref={canvasRef} className="lp-canvas" />
                        {seeds.map((sd, j) => (
                            <div key={j} ref={(n) => (seedRefs.current[j] = n)} className={`lp-seed${j === 0 ? ' lp-ctrl' : ''}`} style={{ width: 0, height: 0, opacity: 0 }}>
                                {pic(SEED_LOOKS[j])}
                                {j === 0 && <div ref={ctrlTagRef} className="img-tags" style={{ opacity: 0 }}><span className="img-tag">Control</span></div>}
                            </div>
                        ))}
                        <div ref={winRef} className="lp-seed lp-win" style={{ width: 0, height: 0, opacity: 0 }}>
                            {pic(WIN_LOOK)}
                            <div ref={tagRef} className="img-tags" style={{ opacity: 0 }}><span className="img-tag">The winner</span></div>
                        </div>
                    </div>
                    {/* the words: the headline, then the count and its line as one pair, centred. The pair
                        holds still from step to step (the owner, 12 Dec 2026: "when we change the numbers, the
                        whole thing sort of moves"): the count's box is always three figures wide (loop.css), and the
                        line's column is as wide as the longest line (every line sits unseen in the same cell) */}
                    <div className="lp-words">
                        <p className={`lp-count${step === 0 ? ' is-off' : ''}`} aria-hidden="true"><span ref={countRef}>3</span></p>
                        <div aria-live="polite" className="lp-words-swap">
                            {step > 0 && STEPS.slice(1).map((t, i) => <span key={`z${i}`} className="lp-held-h lp-sizer" aria-hidden="true">{t.line}</span>)}
                            <h2 key={step} className={`lp-swap ${step === 0 ? 'lp-held-head' : 'lp-held-h'}`}>{S.line}</h2>
                        </div>
                    </div>
                </div>
            </div>
            <ol className="sr-only">{STEPS.slice(1).map((s, i) => <li key={i}>{s.n}. {s.line}</li>)}</ol>
        </section>
    );
}
