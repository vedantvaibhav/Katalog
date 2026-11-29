// The simulator's made-up evolution (an illustration, not client data). Each product type and
// outcome gets a seeded "taste": a best picture, light and framing, plus a sweet spot for two
// fine dials (how strong the grade is, where the crop sits) that only small steps can find.
import { FRAMES, LIGHTS, OUTCOMES, TYPES } from './data.js';

export const GENS = 6;

export function rng(seedStr) {
    let h = 1779033703 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = h >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function preferences(type, outcome) {
    const r = rng(`${type}:${outcome}`);
    const w = (n) => { const a = Array.from({ length: n }, () => 0.2 + r() * 0.45); a[Math.floor(r() * n)] = 1; return a; };
    return { src: w(TYPES[type].sources.length), light: w(LIGHTS.length), frame: w(FRAMES.length), mirror: r() < 0.5, grade: 0.2 + r() * 0.6, shift: 0.2 + r() * 0.6 };
}

let uid = 0;
export function variant(type, r, g = {}) {
    const n = TYPES[type].sources.length;
    return {
        id: ++uid, src: g.src ?? Math.floor(r() * n), light: g.light ?? pick(r, LIGHTS), frame: g.frame ?? pick(r, FRAMES), mirror: g.mirror ?? r() < 0.5,
        grade: g.grade ?? r(), shift: g.shift ?? r(), score: null
    };
}
export function child(type, r, a, b) {
    const mix = (k) => (r() < 0.5 ? a[k] : b[k]);
    const g = { src: mix('src'), light: mix('light'), frame: mix('frame'), mirror: mix('mirror'), grade: (a.grade + b.grade) / 2, shift: mix('shift') };
    if (r() < 0.45) { const k = pick(r, ['src', 'light', 'frame', 'mirror']); g[k] = variant(type, r)[k]; }
    g.grade = clamp01(g.grade + (r() - 0.5) * 0.18);
    g.shift = clamp01(g.shift + (r() - 0.5) * 0.18);
    return variant(type, r, g);
}
export function fitness(v, p, r, gen) {
    const pick3 = 0.45 * p.src[v.src] + 0.33 * p.light[LIGHTS.indexOf(v.light)] + 0.22 * p.frame[FRAMES.indexOf(v.frame)];
    const fine = 1 - Math.min(1, (Math.abs(v.grade - p.grade) + Math.abs(v.shift - p.shift)) * 1.5);
    const m = v.mirror === p.mirror ? 1 : 0.94;
    const noise = (r() - 0.5) * 0.08 * (1 - gen / (GENS + 2));
    return Math.max(1, Math.min(99, Math.round((Math.pow(pick3, 1.4) * 0.6 * m + fine * 0.4 + noise) * 97)));
}
const mode = (arr) => { const c = {}; arr.forEach((x) => { c[x] = (c[x] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
export function lesson(type, outcome, top) {
    const S = TYPES[type].sources;
    const light = mode(top.map((v) => v.light));
    const subject = mode(top.map((v) => S[v.src].subject));
    const setting = mode(top.map((v) => S[v.src].setting));
    const frame = mode(top.map((v) => v.frame)).toLowerCase();
    const noun = OUTCOMES.find((o) => o.key === outcome).noun;
    return `${light === 'Daylight' ? 'Daylight' : `${light} light`}, ${subject}, ${setting} setting, ${frame} framing wins for this ${noun}.`;
}
