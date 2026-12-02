// The board's pictures and its 300 tiles (Board.jsx). Every picture is a window on a case study image in
// public/work/ (the crop helpers in data.js), mostly the 3x3 catalog sheet: one product,
// many ways. The 300 tiles are drawn on one canvas (Board.jsx) from a small atlas cut once from
// these windows; the four first pictures (the control and its first three variations) and the
// winner are elements of their own, each one of the nine looks pics.js cuts from the sheet.
import { crop } from './data.js';

/** The board's two shapes, both 300 tiles of about 4:5: wide (the board sits above its words, so
 * it is broad and low) and, on phones, nearly square. `ratio` is the board's width over its height. */
export const GRIDS = {
    wide: { cols: 25, rows: 12, ratio: '5 / 3' },
    tall: { cols: 20, rows: 15, ratio: '80 / 75' }
};
/** The funnel: how many pictures are left after each cut. */
export const LEVELS = [300, 40, 8, 1];

// one cell of the catalog sheet, at a height (dy, fraction of the cell) and a zoom
const cell = (i, dy = 0.42, zoom = 1) => crop('catalog', (i % 3 + 0.5) / 3, (Math.floor(i / 3) + dy) / 3, 1 / 3, zoom);

const SOURCES = [
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => cell(i)),
    ...[0, 2, 3, 4, 5, 7, 8].map((i) => cell(i, 0.3, 1.35)),
    ...[0, 1, 4, 5, 6, 8].map((i) => cell(i, 0.62, 1.2)),
    crop('shein', 0.44, 0.45, 0.4), crop('shein', 0.62, 0.72, 0.3),
    crop('derby', 0.5, 0.42, 0.72), crop('derby', 0.55, 0.3, 0.4),
    crop('sneakers', 0.58, 0.5, 0.36), crop('sneakers', 0.3, 0.3, 0.3),
    crop('crafeed', 0.3, 0.5, 0.3), crop('crafeed', 0.63, 0.3, 0.22), crop('crafeed', 0.9, 0.45, 0.2),
    crop('celio', 0.17, 0.6, 0.26), crop('celio', 0.84, 0.45, 0.26),
    crop('ethnic', 0.24, 0.45, 0.36), crop('ethnic', 0.75, 0.6, 0.36),
    crop('vh', 0.5, 0.45, 0.9)
];
export { SOURCES };

// a small integer hash, so the board looks shuffled but is the same on every visit
const h = (n) => { let x = (n * 2654435761) | 0; x ^= x >>> 15; x = Math.imul(x, 2246822519); x ^= x >>> 13; return x >>> 0; };

/** The first four pictures, which the board grows out of: the control (the product's plain look,
 * the picture that comes down from the wheel) and the first three variations of it. */
export const SEED_LOOKS = [5, 0, 3, 8];
export const SEED_CROP = SEED_LOOKS.map((i) => cell(i));
/** The winner is a variation, not one of the control's pictures: this look (it is SOURCES[4] too, for its tile). */
export const WIN_LOOK = 4;

/**
 * Every tile: its place, its picture, its rank (by distance from the middle, so the board grows out
 * from the first four) and its level k (0: cut at 40, 1: one of the 40, 2: one of the 8, 3: the
 * winner). The seeds (the control, then three variations) are drawn as their own elements over
 * their cells (they glide from big to small); `seedAt` is where the four sit, side by side in the
 * middle row. `winner` is the variation that is left at the end (its own element too).
 */
export function board({ cols, rows }) {
    const midR = Math.floor(rows / 2), midC = Math.floor(cols / 2);
    const seedAt = [[midR, midC - 2], [midR, midC - 1], [midR, midC], [midR, midC + 1]];
    const tiles = Array.from({ length: cols * rows }, (_, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        const seed = seedAt.findIndex(([sr, sc]) => sr === r && sc === c);
        const d = seed >= 0 ? -1 + seed * 0.01 : Math.hypot((c - midC) * 0.8, r - midR) + (h(i) % 11) / 30;
        return { i, r, c, seed, d, k: 0, src: h(i + 7) % SOURCES.length, flip: h(i + 3) % 3 === 0 };
    });
    const byDist = [...tiles].sort((a, b) => a.d - b.d);
    byDist.forEach((t, rank) => { t.rank = rank; });
    // who survives each cut, spread over the board. The control stays on the board through the
    // test (it is what the eight go live against); the one left at the end is a variation
    const pool = byDist.slice(4).map((t) => ({ t, o: h(t.i + 101) })).sort((a, b) => a.o - b.o).map((x) => x.t);
    pool.slice(0, 36).forEach((t) => { t.k = 1; });
    pool.slice(0, 6).forEach((t) => { t.k = 2; });
    const seeds = [0, 1, 2, 3].map((s) => tiles.find((t) => t.seed === s));
    seeds[0].k = 2; seeds[1].k = 1; seeds[2].k = 2; seeds[3].k = 1;
    const winner = pool[0];
    winner.k = 3; winner.src = WIN_LOOK; winner.flip = false;
    return { tiles, seeds, seedAt, winner, cols, rows };
}

/** A picture's box on the board (px), for a board of w x h, cols x rows, with gap g between tiles. */
export function cellRect(r, c, w, hgt, g, cols, rows) {
    const tw = (w - g * (cols - 1)) / cols, th = (hgt - g * (rows - 1)) / rows;
    return { x: c * (tw + g), y: r * (th + g), w: tw, h: th };
}
