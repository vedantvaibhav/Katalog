// "So the next round starts from what already sells.", the last step of the Warehouse's story
// (Story.jsx): the next round's three hundred variations, drawn on a canvas. They start as a pale
// mix of every garment; a wave passes out from the middle and each tile turns over to one that
// carries what the winner had: its trait (the example trait Outerwear: coats teach jackets) and
// its backdrop (LED_BG, the winner's own), at full strength. A few stay a mix on the plain fill:
// the loop still tries new things. An illustration.
import { GARMENTS, TRAITS, clamp01 } from './data.js';

export const N = 300;
export const LEARNED = TRAITS.find((t) => t.id === 'outer');
/** The winner's backdrop: the tiles it leads take it. */
export const LED_BG = '#f6d6c2';
const SMART = GARMENTS.filter((g) => LEARNED.ids.includes(g.slug));
const hash = (i, s) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(s + 7, 40503)) >>> 0) >>> 3;

function plan(cols, rows) {
    const cx = (cols - 1) / 2, cy = (rows - 1) / 2;
    return Array.from({ length: N }, (_, i) => {
        const x = i % cols, y = Math.floor(i / cols);
        const explore = hash(i, 5) % 100 < 12;       // about one in eight keeps exploring
        return {
            x, y, led: !explore,
            from: GARMENTS[hash(i, 3) % GARMENTS.length],
            to: explore ? GARMENTS[hash(i, 9) % GARMENTS.length] : SMART[hash(i, 7) % SMART.length],
            d: Math.hypot((x - cx) / cols, (y - cy) / rows) / 0.72 + (hash(i, 11) % 13) / 110
        };
    });
}

/** The grid for a box: as many columns as keep each tile about 4:5, from those that fill every row. */
export function fit(W, H, prev) {
    if (prev && prev.W === W && prev.H === H) return prev;
    const ideal = Math.sqrt((W * N) / (0.8 * Math.max(1, H)));
    const cols = [10, 12, 15, 20, 25, 30, 50, 60].reduce((b, c) => (Math.abs(Math.log(c / ideal)) < Math.abs(Math.log(b / ideal)) ? c : b));
    const rows = Math.ceil(N / cols);
    return { cols, rows, W, H, tiles: prev && prev.cols === cols ? prev.tiles : plan(cols, rows) };
}

/** The garments' stills, loading; `onload` each time one arrives. */
export function loadStills(onload) {
    const imgs = new Map();
    GARMENTS.forEach((g) => {
        const im = new Image();
        im.decoding = 'async'; im.onload = onload; im.src = g.src;
        imgs.set(g.src, im);
    });
    return imgs;
}

/** Draw the three hundred at `p` (0 a mix of everything, 1 led by what won). */
export function paint(cv, grid, p, imgs) {
    if (!cv || !grid || !grid.tiles.length) return;
    const { W, H, cols, rows } = grid;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const gap = Math.max(2, Math.min(5, W / cols * 0.08));
    const tw = (W - gap * (cols - 1)) / cols, th = (H - gap * (rows - 1)) / rows;
    const r = Math.min(6, tw * 0.12);
    const wave = p * 1.35;
    for (const t of grid.tiles) {
        const turn = clamp01((wave - t.d) * 4);
        const face = turn < 0.5 ? t.from : t.to;
        const sy = Math.max(0.04, Math.abs(Math.cos(turn * Math.PI)));
        const x = t.x * (tw + gap), h = th * sy, y = t.y * (th + gap) + (th - h) / 2;
        const strong = turn >= 0.5;
        ctx.globalAlpha = 1;
        ctx.fillStyle = strong ? (t.led ? LED_BG : '#f4f3f1') : '#f7f6f4';
        ctx.beginPath(); ctx.roundRect(x, y, tw, h, r); ctx.fill();
        const im = imgs.get(face.src);
        if (im && im.complete && im.naturalWidth) {
            // the still, contained in the tile (they are 4:5 with room round them)
            const pad = tw * 0.04;
            const s = Math.min((tw - pad * 2) / im.naturalWidth, (th - pad * 2) / im.naturalHeight);
            const iw = im.naturalWidth * s, ih = im.naturalHeight * s * sy;
            ctx.globalAlpha = strong ? 1 : 0.32;
            ctx.drawImage(im, x + (tw - iw) / 2, t.y * (th + gap) + (th - ih) / 2, iw, ih);
        }
    }
    ctx.globalAlpha = 1;
}
