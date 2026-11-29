// Reads product pictures in the browser, with a canvas. Nothing leaves the device.
// Per picture: shape, size, background evenness, light, colour, a five-colour palette,
// how much of the frame the product fills, sharpness and a small fingerprint for look-alikes.

const SIZE = 192; // longest side we read at

export async function loadImage(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    await img.decode();
    return img;
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const std = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };

function rgbToHsv(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) {
        if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
        h *= 60; if (h < 0) h += 360;
    }
    return [h, mx ? d / mx : 0, mx / 255];
}

// a small seeded random, so the same pictures always read the same
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function kmeans(px, k = 5, iters = 10, seed = 7) {
    const rand = rng(seed);
    const n = px.length / 3;
    if (!n) return [];
    const cent = [];
    // k-means++ start
    let i0 = Math.floor(rand() * n);
    cent.push([px[i0 * 3], px[i0 * 3 + 1], px[i0 * 3 + 2]]);
    const d2 = new Float32Array(n);
    while (cent.length < k) {
        let sum = 0;
        for (let i = 0; i < n; i++) {
            let best = Infinity;
            for (const c of cent) { const dr = px[i * 3] - c[0], dg = px[i * 3 + 1] - c[1], db = px[i * 3 + 2] - c[2]; best = Math.min(best, dr * dr + dg * dg + db * db); }
            d2[i] = best; sum += best;
        }
        let t = rand() * sum, j = 0;
        for (; j < n - 1; j++) { t -= d2[j]; if (t <= 0) break; }
        cent.push([px[j * 3], px[j * 3 + 1], px[j * 3 + 2]]);
    }
    const lab = new Uint8Array(n);
    for (let it = 0; it < iters; it++) {
        const acc = cent.map(() => [0, 0, 0, 0]);
        for (let i = 0; i < n; i++) {
            let best = Infinity, bi = 0;
            for (let c = 0; c < k; c++) { const dr = px[i * 3] - cent[c][0], dg = px[i * 3 + 1] - cent[c][1], db = px[i * 3 + 2] - cent[c][2]; const d = dr * dr + dg * dg + db * db; if (d < best) { best = d; bi = c; } }
            lab[i] = bi; const a = acc[bi]; a[0] += px[i * 3]; a[1] += px[i * 3 + 1]; a[2] += px[i * 3 + 2]; a[3]++;
        }
        acc.forEach((a, c) => { if (a[3]) cent[c] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
    }
    const counts = new Array(k).fill(0);
    for (let i = 0; i < n; i++) counts[lab[i]]++;
    return cent.map((c, i) => ({ rgb: c.map(Math.round), share: counts[i] / n })).filter((c) => c.share > 0).sort((a, b) => b.share - a.share);
}

export const hex = ([r, g, b]) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

export function analyzeImage(img, name = '') {
    const W0 = img.naturalWidth, H0 = img.naturalHeight;
    const s = SIZE / Math.max(W0, H0);
    const w = Math.max(8, Math.round(W0 * s)), h = Math.max(8, Math.round(H0 * s));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const N = w * h;
    const lum = new Float32Array(N);
    let sSum = 0, warmSum = 0;
    const sample = [];
    const step = Math.max(1, Math.floor(N / 1800));
    for (let i = 0; i < N; i++) {
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
        lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const [, sat, v] = rgbToHsv(r, g, b);
        sSum += sat * Math.min(1, v * 1.6);
        warmSum += (r - b) / 255;
        if (i % step === 0) sample.push(r, g, b);
    }
    const lumArr = Array.from(lum);
    const brightness = mean(lumArr) / 255;
    const contrast = std(lumArr) / 128;
    const saturation = sSum / N;
    const warmth = warmSum / N; // -1 cool … +1 warm

    // the edges: a ring a few percent wide
    const ring = Math.max(2, Math.round(Math.min(w, h) * 0.05));
    const edge = [];
    const er = [], eg = [], eb = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (x < ring || y < ring || x >= w - ring || y >= h - ring) {
            const i = y * w + x; edge.push(lum[i]); er.push(d[i * 4]); eg.push(d[i * 4 + 1]); eb.push(d[i * 4 + 2]);
        }
    }
    const edgeRGB = [mean(er), mean(eg), mean(eb)];
    const edgeVar = (std(er) + std(eg) + std(eb)) / 3;
    const uniformity = clamp(1 - edgeVar / 55);

    // subject: pixels that differ from the edge colour; its trimmed bounding box
    const thr = 38 + edgeVar * 0.8;
    const xs = [], ys = [];
    let fg = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const dist = Math.hypot(d[i * 4] - edgeRGB[0], d[i * 4 + 1] - edgeRGB[1], d[i * 4 + 2] - edgeRGB[2]);
        if (dist > thr) { fg++; if ((x + y) % 2 === 0) { xs.push(x); ys.push(y); } }
    }
    let fill = 0.6;
    if (xs.length > 20) {
        xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
        const q = (a, p) => a[Math.floor((a.length - 1) * p)];
        const bw = (q(xs, 0.98) - q(xs, 0.02)) / w, bh = (q(ys, 0.98) - q(ys, 0.02)) / h;
        fill = clamp(0.5 * bw * bh + 0.5 * Math.sqrt(fg / N));
    }
    if (uniformity < 0.35) fill = clamp(0.55 + fill * 0.4); // busy scenes: the frame is the subject

    // sharpness: variance of the Laplacian
    const lap = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        lap.push(4 * lum[i] - lum[i - 1] - lum[i + 1] - lum[i - w] - lum[i + w]);
    }
    const lapVar = std(lap) ** 2;
    const sharpness = clamp(Math.log10(1 + lapVar) / 3.2);

    // average hash, 8x8
    const hc = document.createElement('canvas'); hc.width = 8; hc.height = 8;
    const hx = hc.getContext('2d', { willReadFrequently: true });
    hx.drawImage(img, 0, 0, 8, 8);
    const hd = hx.getImageData(0, 0, 8, 8).data;
    const hl = []; for (let i = 0; i < 64; i++) hl.push(hd[i * 4] * 0.3 + hd[i * 4 + 1] * 0.59 + hd[i * 4 + 2] * 0.11);
    const hm = mean(hl);
    const hash = hl.map((v) => (v > hm ? 1 : 0));

    const palette = kmeans(sample, 5);
    const aspect = W0 / H0;
    return {
        name, w: W0, h: H0, aspect, megapixels: (W0 * H0) / 1e6,
        brightness, contrast, saturation, warmth, uniformity, edgeRGB, fill, sharpness, hash, palette
    };
}

const hamming = (a, b) => a.reduce((s, v, i) => s + (v !== b[i] ? 1 : 0), 0);

export function aspectName(a) {
    if (Math.abs(a - 1) < 0.06) return 'Square';
    if (Math.abs(a - 4 / 5) < 0.05) return '4:5 portrait';
    if (Math.abs(a - 2 / 3) < 0.05) return '2:3 portrait';
    if (Math.abs(a - 9 / 16) < 0.05) return '9:16 tall';
    if (Math.abs(a - 3 / 2) < 0.08) return '3:2 landscape';
    if (Math.abs(a - 16 / 9) < 0.08) return '16:9 wide';
    if (a < 1) return 'Portrait';
    return 'Landscape';
}

// Everything at once: consistency, palette mood, variety, look-alikes, and each picture's blend.
export function aggregate(items) {
    const n = items.length;
    const by = (k) => items.map((it) => it[k]);
    const logA = items.map((it) => Math.log(it.aspect));
    const aspectGroups = {};
    items.forEach((it) => { const k = aspectName(it.aspect); aspectGroups[k] = (aspectGroups[k] || 0) + 1; });
    const topAspect = Object.entries(aspectGroups).sort((a, b) => b[1] - a[1])[0];

    const framing = clamp(1 - (std(logA) * 2.2 + std(by('fill')) * 1.6));
    const light = clamp(1 - (std(by('brightness')) * 2.4 + std(by('contrast')) * 2));
    const edgeL = items.map((it) => it.edgeRGB.reduce((s, v) => s + v, 0) / 3 / 255);
    const background = clamp(0.55 * mean(by('uniformity')) + 0.45 * (1 - std(edgeL) * 3));

    // look-alikes
    const dupes = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (hamming(items[i].hash, items[j].hash) <= 5) dupes.push([i, j]);

    // variety: how far apart the pictures' fingerprints and colours sit
    let hd = 0, pairs = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { hd += hamming(items[i].hash, items[j].hash) / 64; pairs++; }
    const variety = clamp(pairs ? (hd / pairs) * 1.6 + std(by('warmth')) * 1.5 : 0);

    // the catalog's palette: pool every picture's colours, run k-means again
    const pool = [];
    items.forEach((it) => it.palette.forEach((c) => { const reps = Math.max(1, Math.round(c.share * 40)); for (let r = 0; r < reps; r++) pool.push(...c.rgb); }));
    const palette = kmeans(pool, 5, 12, 11);

    const avg = {
        brightness: mean(by('brightness')), contrast: mean(by('contrast')), saturation: mean(by('saturation')),
        warmth: mean(by('warmth')), uniformity: mean(by('uniformity')), fill: mean(by('fill')), sharpness: mean(by('sharpness')),
        megapixels: mean(by('megapixels'))
    };
    return { n, framing, light, background, variety, dupes, palette, avg, aspectGroups, topAspect: topAspect ? { name: topAspect[0], count: topAspect[1] } : null };
}
