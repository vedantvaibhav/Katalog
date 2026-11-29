// Step 2 of putting a generated 3D model on the stage: pack its points (from mesh-to-points.py)
// as one more outfit in the stage's own packs, beside the three captures.
//
//   node gen/new-clothes/pack-outfit.mjs <points> <name> [--tiers=morph-500k,morph-1m] [--crotch=y] [--neck=y]
//
// The splitting into blocks and the pairing order are the original demo's (its
// tools/build-morph.mjs, kept beside this file as build-morph.orig.mjs), so a morph between this
// outfit and a captured one pairs the same way the captures pair with each other. What is new:
//   - The slots are already fixed by the packs: each block of this outfit fills the slots that
//     block has, taking evenly spaced points where it has more, repeating where it has fewer.
//     The captured outfits are left exactly as they are.
//   - A generated model has no gaussians, only a surface: each point becomes a flat disc lying
//     on the surface, as wide as the space between points there, so the discs close up.
//   - It has no view-dependent colour: its palette is one entry of nothing.
//   - Its top is measured from the points; crotch and neck follow the captures' proportions.
// Writes public/<tier>/<name>.pack and .sh, adds <name> to each meta.json, and prints the
// figure definition to paste into src/splat/figures.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { PLANES, decodeOutfit, largestByte } from '../../src/splat/pack.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const [pointsPath, name] = process.argv.slice(2);
const tiers = (process.argv.find(a => a.startsWith('--tiers=')) ?? '--tiers=morph-500k,morph-1m').slice(8).split(',');
if (!pointsPath || !name) throw new Error('usage: pack-outfit.mjs <points> <name>');

const BLOCKS_LEG = 9, BLOCKS_TORSO = 8, BLOCKS_HEAD = 3;
const SLICES = 20, ANGLE_BINS = 96;
const CELLS = BLOCKS_LEG * 2 + BLOCKS_TORSO + BLOCKS_HEAD;
const SH_COEFFS = 15;
const DISC = 0.95;      // a disc's spread (one standard deviation) as a share of the space between points: wide enough to close up
const THIN = 0.12;      // its thickness, as a share of its spread
const OPACITY = 255;

// ---- the points ------------------------------------------------------------------------------
const buf = readFileSync(pointsPath);
const headLen = buf.readUInt32LE(0);
const head = JSON.parse(buf.subarray(4, 4 + headLen).toString('utf8'));
const M = head.count;
let o = 4 + headLen;
const f32 = (n) => { const a = new Float32Array(buf.buffer.slice(buf.byteOffset + o, buf.byteOffset + o + n * 4)); o += n * 4; return a; };
const pos = f32(M * 3), nrm = f32(M * 3);
const rgb = new Uint8Array(buf.buffer.slice(buf.byteOffset + o, buf.byteOffset + o + M * 3));

// ---- landmarks ---------------------------------------------------------------------------------
const ys = Float32Array.from({ length: M }, (_, i) => pos[i * 3 + 1]).sort();
const topY = ys[Math.floor(M * 0.9995)] + 0.01;
const slice = (y0, y1, f) => { for (let i = 0; i < M; i++) { const y = pos[i * 3 + 1]; if (y >= y0 && y < y1) f(i); } };
// crotch and neck: the Hoodie capture's proportions (0.84 and 1.52 m of 1.86). The generated
// models are mannequins too; measuring them from the points was tried and fooled by wide legs
const flag = (k, d) => Number((process.argv.find(x => x.startsWith(`--${k}=`)) ?? '').split('=')[1]) || d;
const crotchY = flag('crotch', 0.452 * topY);
const neckY = flag('neck', 0.818 * topY);
const ankleY = 0.05 * topY;
const splitX = [0, 0];
console.log(`${name}: ${M} points, top ${topY.toFixed(3)} m, crotch ${crotchY.toFixed(3)}, neck ${neckY.toFixed(3)}`);

// ---- blocks and pairing order (build-morph.mjs's assignCells) -----------------------------------
const clampInt = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v)));
const cell = new Uint16Array(M);
for (let k = 0; k < M; k++) {
    const x = pos[k * 3], y = pos[k * 3 + 1];
    let c;
    if (y < crotchY) {
        const t = Math.max(0, Math.min(1, (y - ankleY) / (crotchY - ankleY)));
        const left = x > splitX[0] + (splitX[1] - splitX[0]) * t;
        c = (left ? 0 : BLOCKS_LEG) + clampInt(y / crotchY * BLOCKS_LEG, BLOCKS_LEG);
    } else if (y < neckY) {
        c = BLOCKS_LEG * 2 + clampInt((y - crotchY) / (neckY - crotchY) * BLOCKS_TORSO, BLOCKS_TORSO);
    } else {
        c = BLOCKS_LEG * 2 + BLOCKS_TORSO + clampInt((y - neckY) / (topY - neckY) * BLOCKS_HEAD, BLOCKS_HEAD);
    }
    cell[k] = c;
}
const start = new Uint32Array(CELLS + 1);
for (let k = 0; k < M; k++) start[cell[k] + 1]++;
for (let c = 0; c < CELLS; c++) start[c + 1] += start[c];
const order = new Uint32Array(M);
for (let k = 0; k < M; k++) order[k] = k;
order.sort((a, b) => (cell[a] - cell[b]) || (pos[a * 3 + 1] - pos[b * 3 + 1]));
const key = new Float64Array(M);
for (let c = 0; c < CELLS; c++) {
    const base = start[c], n = start[c + 1] - base;
    for (let q = 0; q < SLICES; q++) {
        const i0 = base + Math.floor(q * n / SLICES), i1 = base + Math.floor((q + 1) * n / SLICES);
        let sx = 0, sz = 0, sw = 0;
        for (let i = i0; i < i1; i++) { const g = order[i]; sx += pos[g * 3]; sz += pos[g * 3 + 2]; sw++; }
        const cx = sx / (sw || 1), cz = sz / (sw || 1);
        for (let i = i0; i < i1; i++) {
            const g = order[i];
            const dx = pos[g * 3] - cx, dz = pos[g * 3 + 2] - cz;
            const bin = Math.min(ANGLE_BINS - 1, Math.floor((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI) * ANGLE_BINS));
            key[g] = (c * SLICES + q) * 1024 + bin + Math.min(0.999, Math.hypot(dx, dz));
        }
    }
}
order.sort((a, b) => key[a] - key[b]);

const regionRange = (c) => {
    if (c < BLOCKS_LEG) return [0, BLOCKS_LEG];
    if (c < BLOCKS_LEG * 2) return [BLOCKS_LEG, BLOCKS_LEG * 2];
    if (c < BLOCKS_LEG * 2 + BLOCKS_TORSO) return [BLOCKS_LEG * 2, BLOCKS_LEG * 2 + BLOCKS_TORSO];
    return [BLOCKS_LEG * 2 + BLOCKS_TORSO, CELLS];
};

// a disc lying on the surface: the rotation taking +Z to the normal
const discQuat = (nx, ny, nz) => {
    if (nz < -0.999999) return [1, 0, 0, 0];
    let x = -ny, y = nx, z = 0, w = 1 + nz;
    const l = Math.hypot(x, y, z, w);
    x /= l; y /= l; z /= l; w /= l;
    return w < 0 ? [-x, -y, -z, -w] : [x, y, z, w];
};

// ---- one pack per tier ---------------------------------------------------------------------------
for (const tier of tiers) {
    const dir = join(root, 'public', tier);
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
    if (!meta.sh) throw new Error(`${tier}: expected a pack with view-dependent colour`);
    const [lnMin, lnMax] = meta.scaleRange;
    const posMin = meta.pos.min, step = meta.pos.step;

    // which points each block keeps: all of them, or evenly spaced ones where there are more than slots
    const keep = [];
    const keptStart = new Uint32Array(CELLS + 1);
    const spacing = new Float32Array(CELLS);
    for (let c = 0; c < CELLS; c++) {
        const base = start[c], n = start[c + 1] - base, slots = meta.blocks[c];
        const m = Math.min(n, slots);
        for (let j = 0; j < m; j++) keep.push(order[base + Math.floor((j + 0.5) * n / m)]);
        keptStart[c + 1] = keptStart[c] + m;
        // the block's share of the surface over the points it keeps
        spacing[c] = m ? Math.sqrt(head.area * (n / M) / m) : 0;
    }
    const n = keep.length;

    const source = [];
    for (let c = 0; c < CELLS; c++) {
        let src = c;
        if (meta.blocks[c] > 0 && keptStart[c + 1] === keptStart[c]) {
            const [lo, hi] = regionRange(c);
            src = -1;
            for (let d = 1; d < hi - lo && src < 0; d++) {
                if (c - d >= lo && keptStart[c - d + 1] > keptStart[c - d]) src = c - d;
                else if (c + d < hi && keptStart[c + d + 1] > keptStart[c + d]) src = c + d;
            }
            if (src < 0) throw new Error(`${name}: region of block ${c} is empty`);
        }
        source.push(src);
    }

    const planeCount = meta.planes;
    const planes = new Uint8Array(n * planeCount);
    const plane = i => planes.subarray(i * n, (i + 1) * n);
    const u8 = v => Math.max(0, Math.min(255, Math.round(v)));
    for (let a = 0; a < 3; a++) {
        const lo = plane(a * 2), hi = plane(a * 2 + 1);
        let prev = 0;
        for (let u = 0; u < n; u++) {
            const v = Math.round((pos[keep[u] * 3 + a] - posMin[a]) / step);
            const d = v - prev;
            prev = v;
            const z = (d << 1) ^ (d >> 31);
            if (z > 65535) throw new Error(`${name}: position step too large for the format`);
            lo[u] = z & 255; hi[u] = z >> 8;
        }
    }
    const cellOf = new Uint16Array(n);
    for (let c = 0; c < CELLS; c++) for (let u = keptStart[c]; u < keptStart[c + 1]; u++) cellOf[u] = c;
    {
        const cc = [plane(6), plane(7), plane(8)], which = plane(9), fix = plane(10);
        const s0 = plane(11), s1 = plane(12), s2 = plane(13);
        const g8 = plane(14), rg = plane(15), bg = plane(16), al = plane(17);
        const ln = v => u8((Math.max(lnMin, Math.min(lnMax, v)) - lnMin) / (lnMax - lnMin) * 255);
        const b = [0, 0, 0, 0];
        for (let u = 0; u < n; u++) {
            const g = keep[u];
            const q = discQuat(nrm[g * 3], nrm[g * 3 + 1], nrm[g * 3 + 2]);
            for (let j = 0; j < 4; j++) b[j] = Math.round(q[j] * 127.5 + 127.5);
            let m = 0;
            for (let j = 1; j < 4; j++) if (Math.abs(b[j] - 127.5) > Math.abs(b[m] - 127.5)) m = j;
            const negative = b[m] < 127.5 ? 4 : 0;
            let sum = 0, r = 0;
            for (let j = 0; j < 4; j++) {
                if (j === m) continue;
                cc[r++][u] = b[j];
                sum += (b[j] / 127.5 - 1) ** 2;
            }
            which[u] = m | negative;
            fix[u] = (b[m] - largestByte(sum, negative)) & 255;

            const spread = Math.log(spacing[cellOf[u]] * DISC);
            const a = ln(spread);
            s0[u] = a;
            s1[u] = (ln(spread) - a) & 255;
            s2[u] = (ln(spread + Math.log(THIN)) - a) & 255;
            g8[u] = rgb[g * 3 + 1];
            rg[u] = (rgb[g * 3] - rgb[g * 3 + 1]) & 255;
            bg[u] = (rgb[g * 3 + 2] - rgb[g * 3 + 1]) & 255;
            al[u] = OPACITY;
        }
    }
    // no view-dependent colour: every point uses palette entry 0, which is nothing
    for (let u = 0; u < n; u++) {
        plane(PLANES)[u] = 0; plane(PLANES + 1)[u] = 0;
        plane(PLANES + 2)[u] = 128; plane(PLANES + 3)[u] = 128; plane(PLANES + 4)[u] = 128;
    }
    const shFile = `${name}.sh`;
    writeFileSync(join(dir, shFile), gzipSync(new Uint8Array(SH_COEFFS * 3), { level: 9 }));
    const file = `${name}.pack`;
    const zipped = gzipSync(planes, { level: 9 });
    writeFileSync(join(dir, file), zipped);

    const fig = {
        file, gaussians: n, topY: +topY.toFixed(4), start: Array.from(keptStart), source,
        sh: { file: shFile, count: 1, codebook: new Array(256).fill(0), frame: [0, 0, 0, 1] },
        generated: head.source
    };
    const decoded = decodeOutfit(planes, meta, fig);
    let repeats = 0;
    for (let s = 0; s < meta.count; s++) if (decoded.col[s * 4 + 3] === 0) repeats++;
    fig.repeats = repeats;
    meta.figures[name] = fig;
    writeFileSync(join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
    const used = spacing.filter(Boolean);
    console.log(`${tier}: ${n} discs (${repeats} hidden repeats), ${(zipped.length / 1e6).toFixed(1)} MB, discs ${(Math.min(...used) * 1000).toFixed(1)}..${(Math.max(...used) * 1000).toFixed(1)} mm apart`);
}

// ---- the figure definition for src/splat/figures.js ------------------------------------------------
// The rig's joints, from the landmarks and the Hoodie capture's proportions
const r = v => +v.toFixed(3);
const nearest = (x, y, front) => {
    // the point on the surface nearest (x, y) seen from the front (or the back)
    let best = -1, bd = Infinity;
    for (let i = 0; i < M; i++) {
        const dx = pos[i * 3] - x, dy = pos[i * 3 + 1] - y;
        const d = dx * dx + dy * dy - (front ? 1 : -1) * pos[i * 3 + 2] * 0.02;
        if (d < bd) { bd = d; best = i; }
    }
    return [r(pos[best * 3]), r(pos[best * 3 + 1]), r(pos[best * 3 + 2])];
};
const def = {
    joints: {
        pelvis: [0, r(crotchY + 0.11), 0], spine: [0, r(crotchY + 0.28), 0], chest: [0, r(crotchY + 0.48), 0], neck: [0, r(neckY), 0],
        hipL: [0.09, r(crotchY + 0.08), 0], kneeL: [0.1, r(crotchY * 0.6), 0.01], ankleL: [0.105, r(ankleY), 0],
        hipR: [-0.09, r(crotchY + 0.08), 0], kneeR: [-0.1, r(crotchY * 0.6), 0.01], ankleR: [-0.105, r(ankleY), 0]
    },
    crotchY: r(crotchY), splitX,
    anchors: {
        top: nearest(0.13, crotchY + 0.45, true), inner: nearest(0, crotchY + 0.42, true),
        bottoms: nearest(0.1, crotchY * 0.74, true), shoes: nearest(-0.08, ankleY, true), back: nearest(0, crotchY + 0.45, false)
    }
};
console.log(JSON.stringify(def));
