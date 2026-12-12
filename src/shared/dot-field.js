// The dot field behind "Send us one product." in the band at the foot of every page (after a
// reference the owner sent, 2 Dec 2026): a light grid of small rounded squares, most of them a
// faint grey, a scattering lit in colour. Every 90 ms three go out and three light somewhere
// else, each fading in a third of a second, so the field twinkles briskly (the owner: faster). Nothing lights behind the
// words in the middle. Used by src/pages.js and src/shared/Shell.jsx alike. Plain canvas.
//
// mountDotField(canvas) fills the canvas to its box and keeps it going while it is on screen;
// with reduced motion it draws one still field. Returns a function that stops it.

const GREY = [20, 20, 20, 0.08];
/** The lit colours: the studio's orange and ink, and the reference's pink, violet, blue, green. */
const LIT = [
    [255, 91, 15], [255, 91, 15], [20, 20, 20], [20, 20, 20], [244, 114, 208], [168, 85, 190], [37, 132, 235], [140, 220, 110]
];
const SHARE = 0.075;        // how much of the field is lit at once
const FADE = 340;           // ms for a dot to light or go out

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ clear?: boolean, top?: number, fps?: number }} [opts]
 *     clear: keep the middle unlit for words (the band; default true).
 *     top: the share of the height that is drawn at all, from the top (default 1). A case study's
 *       side card passes 0.6: a CSS mask fades the field out below that, so the rest is never seen.
 *     fps: draw at most this often (default: every frame). The card asks for 30: it is sticky, so
 *       it stays on screen, and drawing for as long as someone reads the story; a swap only comes
 *       every 90ms anyway.
 *     A case study's side card passes { clear: false, top: 0.6, fps: 30 }: its words sit below the field.
 * @returns {() => void}
 */
export function mountDotField(canvas, { clear = true, top = 1, fps = 0 } = {}) {
    const g = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, dpr = 1, gap = 30, size = 7, cols = 0, rows = 0;
    let cells = [];         // {c: colour or null, from, to, t0}
    let raf = 0, on = false, nextSwap = 0, lastDraw = 0, drawn = 0;

    const quiet = (x, y) => {
        if (!clear) return false;
        // the words sit in an ellipse in the middle; keep it to grey
        const dx = (x - w / 2) / (w * 0.27), dy = (y - h / 2) / (h * 0.3);
        return dx * dx + dy * dy < 1;
    };
    const pos = (i) => [gap / 2 + (i % cols) * gap + (w - cols * gap) / 2, gap / 2 + Math.floor(i / cols) * gap + (h - rows * gap) / 2];
    const pick = () => LIT[(Math.random() * LIT.length) | 0];

    const size2 = () => {
        const r = canvas.getBoundingClientRect();
        dpr = Math.min(2, devicePixelRatio || 1);
        w = r.width; h = r.height;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        gap = w < 640 ? 22 : 30; size = w < 640 ? 5 : 7;
        cols = Math.floor(w / gap); rows = Math.floor(h / gap);
        drawn = cols * Math.min(rows, Math.ceil(rows * top));    // the cells that are ever seen
        cells = Array.from({ length: drawn }, (_, i) => {
            const [x, y] = pos(i);
            const lit = !quiet(x, y) && Math.random() < SHARE;
            return { c: lit ? pick() : null, a: lit ? 1 : 0, from: lit ? 1 : 0, to: lit ? 1 : 0, t0: 0 };
        });
        draw(performance.now());
    };

    const swap = (now) => {
        // one goes out, one lights elsewhere
        const litIdx = [], darkIdx = [];
        cells.forEach((cell, i) => { if (cell.to === 1) litIdx.push(i); else if (!quiet(...pos(i))) darkIdx.push(i); });
        if (litIdx.length) { const c = cells[litIdx[(Math.random() * litIdx.length) | 0]]; c.from = c.a; c.to = 0; c.t0 = now; }
        if (darkIdx.length) { const c = cells[darkIdx[(Math.random() * darkIdx.length) | 0]]; c.c = pick(); c.from = c.a; c.to = 1; c.t0 = now; }
    };

    const draw = (now) => {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        const rad = size * 0.28;
        for (let i = 0; i < cells.length; i++) {
            const cell = cells[i];
            if (cell.from !== cell.to) {
                const t = Math.min(1, (now - cell.t0) / FADE);
                cell.a = cell.from + (cell.to - cell.from) * (t * t * (3 - 2 * t));
                if (t >= 1) { cell.from = cell.to; if (cell.to === 0) cell.c = null; }
            }
            const [x, y] = pos(i);
            g.fillStyle = `rgba(${GREY.join(',')})`;
            g.beginPath(); g.roundRect(x - size / 2, y - size / 2, size, size, rad); g.fill();
            if (cell.c && cell.a > 0.01) {
                g.fillStyle = `rgba(${cell.c[0]},${cell.c[1]},${cell.c[2]},${cell.a.toFixed(3)})`;
                g.beginPath(); g.roundRect(x - size / 2, y - size / 2, size, size, rad); g.fill();
            }
        }
    };

    const frame = (now) => {
        raf = 0;
        if (!on) return;
        if (now > nextSwap) { swap(now); swap(now); swap(now); nextSwap = now + 90; }
        if (!fps || now - lastDraw >= 1000 / fps - 2) { draw(now); lastDraw = now; }
        raf = requestAnimationFrame(frame);
    };

    const ro = new ResizeObserver(size2);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
        on = e.isIntersecting && !still;
        if (on && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);
    size2();

    return () => { on = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
}
