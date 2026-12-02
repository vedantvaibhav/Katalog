// Draws the board's 300 tiles on one canvas. The pictures are cut once, at tile size, into a small
// atlas (each window and its mirror image), so a frame is at most 300 rectangles and 300 copies from
// it: cheap enough to redraw on every step of a glide. (300 divs with CSS backgrounds repainted at
// about 6 frames a second while they faded; this holds the frame rate.)
import { IMG } from './data.js';
import { SOURCES, SEED_CROP } from './tiles.js';

const FILL = '#f4f3f1';
const ALL = [...SOURCES, ...SEED_CROP];
let loading = null;
function loadImages() {
    if (!loading) {
        loading = Promise.all(Object.entries(IMG).map(([key, im]) => new Promise((res) => {
            const el = new Image();
            el.onload = () => res([key, el]);
            el.onerror = () => res([key, null]);
            el.src = im.src;
        }))).then((pairs) => Object.fromEntries(pairs));
    }
    return loading;
}

const clamp01 = (t) => Math.max(0, Math.min(1, t));

/**
 * painter(canvas, { tiles, cols, rows }, gap, onReady) → { resize(w, h), draw({ n, s, w, seeds }) }
 * n: tiles shown (by rank), s: the cut (0..3), w: the winner's step forward (0..1),
 * seeds: true to draw the four first pictures as tiles too (the still). (As the winner steps
 * forward Board.jsx blurs the whole canvas away; nothing is dimmed here.)
 */
export function painter(canvas, { tiles, cols, rows }, gap, onReady) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, tw = 0, th = 0, cw = 0, ch = 0;
    let imgs = null, atlas = null, dead = false;

    const build = () => {
        if (!imgs || !W) return;
        cw = Math.max(1, Math.ceil(tw * dpr)); ch = Math.max(1, Math.ceil(th * dpr));
        atlas = document.createElement('canvas');
        atlas.width = cw * ALL.length; atlas.height = ch * 2;
        const a = atlas.getContext('2d');
        a.imageSmoothingEnabled = true; a.imageSmoothingQuality = 'high';
        ALL.forEach((c, i) => {
            const im = imgs[c.key];
            if (!im) return;
            const sx = c.x * im.naturalWidth, sy = c.y * im.naturalHeight, sw = c.w * im.naturalWidth, sh = c.h * im.naturalHeight;
            a.drawImage(im, sx, sy, sw, sh, i * cw, 0, cw, ch);
            a.save(); a.translate((i + 1) * cw, ch); a.scale(-1, 1);
            a.drawImage(im, sx, sy, sw, sh, 0, 0, cw, ch);
            a.restore();
        });
    };
    loadImages().then((m) => { if (dead) return; imgs = m; build(); onReady?.(); });

    return {
        resize(w, h) {
            W = w; H = h;
            dpr = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
            tw = (W - gap * (cols - 1)) / cols; th = (H - gap * (rows - 1)) / rows;
            build();
        },
        draw({ n, s, w, seeds = false }) {
            if (!W) return;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (const t of tiles) {
                const cell = clamp01(n - t.rank);
                if (cell <= 0.004) continue;
                // in device pixels, snapped, so the gaps stay even
                const x = Math.round(t.c * (tw + gap) * dpr), y = Math.round(t.r * (th + gap) * dpr);
                const x2 = Math.round((t.c * (tw + gap) + tw) * dpr), y2 = Math.round((t.r * (th + gap) + th) * dpr);
                ctx.globalAlpha = cell;
                ctx.fillStyle = FILL;
                ctx.fillRect(x, y, x2 - x, y2 - y);
                if (t.seed >= 0 && !seeds) continue;
                // (the winner's own tile empties as it steps forward: Board.jsx draws it as an element then)
                const pic = clamp01(1 + (t.k - s) * 2.5) * (t.k === 3 ? clamp01(1 - w * 6) : 1);
                if (!atlas || pic <= 0.004) continue;
                const idx = t.seed >= 0 ? SOURCES.length + t.seed : t.src;
                ctx.globalAlpha = cell * pic;
                ctx.drawImage(atlas, idx * cw, t.flip ? ch : 0, cw, ch, x, y, x2 - x, y2 - y);
            }
            ctx.globalAlpha = 1;
        },
        stop() { dead = true; }
    };
}
