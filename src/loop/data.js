// The loop page's pictures and words. Every picture is one of the case study images in
// public/work/, cut into 4:5 tiles here (no generated images): a crop is a window on the image.

export const IMG = {
    catalog: { src: '/work/catalog.jpg', w: 1116, h: 2000 },
    celio: { src: '/work/celio.jpg', w: 1600, h: 1288 },
    crafeed: { src: '/work/crafeed.jpg', w: 1600, h: 1128 },
    derby: { src: '/work/derby.jpg', w: 1200, h: 1200 },
    ethnic: { src: '/work/ethnic-wear.jpg', w: 1600, h: 1073 },
    shein: { src: '/work/shein.jpg', w: 1600, h: 1073 },
    sneakers: { src: '/work/sneakers.jpg', w: 1600, h: 1073 },
    vh: { src: '/work/van-heusen.jpg', w: 1100, h: 1513 }
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A 4:5 window on an image, as fractions of it: centre (cx, cy), width wf of the image's width,
// then tightened by zoom (1 = as given).
export function crop(key, cx, cy, wf, zoom = 1) {
    const im = IMG[key];
    let w = (wf * im.w) / zoom;
    let h = w * 1.25;
    if (h > im.h) { h = im.h; w = h * 0.8; }
    const x = clamp(cx * im.w - w / 2, 0, im.w - w);
    const y = clamp(cy * im.h - h / 2, 0, im.h - h);
    return { key, x: x / im.w, y: y / im.h, w: w / im.w, h: h / im.h };
}

// The CSS that shows a crop filling its box.
export function cropStyle(c) {
    const px = c.w < 1 ? (c.x / (1 - c.w)) * 100 : 0;
    const py = c.h < 1 ? (c.y / (1 - c.h)) * 100 : 0;
    return {
        backgroundImage: `url(${IMG[c.key].src})`,
        backgroundSize: `${100 / c.w}% ${100 / c.h}%`,
        backgroundPosition: `${px}% ${py}%`
    };
}

// One cell of the 3x3 catalog sheet (catalog.jpg): one product, nine ways.
const cell = (i, dy = 0.42, wf = 1 / 3) => [(i % 3 + 0.5) / 3, (Math.floor(i / 3) + dy) / 3, wf];

// The tiles that circle the core in the hero.
export const ORBIT = [
    ['catalog', ...cell(0)], ['shein', 0.47, 0.42, 0.36], ['crafeed', 0.6, 0.45, 0.32], ['derby', 0.5, 0.42, 0.72],
    ['catalog', ...cell(1)], ['sneakers', 0.62, 0.5, 0.4], ['ethnic', 0.25, 0.45, 0.36], ['vh', 0.5, 0.5, 0.95],
    ['catalog', ...cell(4)], ['catalog', ...cell(8)], ['crafeed', 0.16, 0.5, 0.3], ['shein', 0.4, 0.5, 0.5],
    ['catalog', ...cell(7, 0.5)], ['ethnic', 0.7, 0.55, 0.36], ['crafeed', 0.86, 0.45, 0.28], ['derby', 0.4, 0.62, 0.55]
].map(([k, cx, cy, wf]) => crop(k, cx, cy, wf));

// ---- The simulator ---------------------------------------------------------------------------
// Each product type has its own pictures, each tagged with what it shows (subject) and where (setting).
// A variant is one of these, plus a light, a framing and a mirror.
const S = (key, cx, cy, wf, subject, setting) => ({ key, cx, cy, wf, subject, setting });

export const TYPES = {
    apparel: {
        label: 'Apparel',
        sources: [
            S('catalog', ...cell(0), 'model at rest', 'studio'),
            S('catalog', ...cell(1), 'back detail', 'studio'),
            S('catalog', ...cell(5), 'model in motion', 'studio'),
            S('derby', 0.52, 0.48, 0.72, 'model in motion', 'studio'),
            S('sneakers', 0.62, 0.52, 0.42, 'model in motion', 'street'),
            S('vh', 0.5, 0.48, 0.95, 'garment alone', 'outdoor'),
            S('ethnic', 0.24, 0.45, 0.36, 'model at rest', 'at-home'),
            S('shein', 0.44, 0.45, 0.4, 'model at rest', 'at-home'),
            S('catalog', ...cell(6), 'close detail', 'studio')
        ]
    },
    beauty: {
        label: 'Beauty',
        sources: [
            S('crafeed', 0.63, 0.25, 0.2, 'pack shot', 'studio'),
            S('crafeed', 0.6, 0.55, 0.22, 'pack shot', 'studio'),
            S('crafeed', 0.77, 0.62, 0.2, 'texture close-up', 'studio'),
            S('crafeed', 0.55, 0.5, 0.2, 'in the feed', 'studio'),
            S('shein', 0.46, 0.33, 0.2, 'on skin', 'at-home'),
            S('catalog', 0.5, 0.06, 0.3, 'on skin', 'studio')
        ]
    },
    home: {
        label: 'Home',
        sources: [
            S('shein', 0.5, 0.6, 0.5, 'lived-in room', 'at-home'),
            S('ethnic', 0.47, 0.75, 0.3, 'styled vignette', 'at-home'),
            S('ethnic', 0.5, 0.4, 0.5, 'lived-in room', 'at-home'),
            S('crafeed', 0.55, 0.55, 0.5, 'styled vignette', 'studio'),
            S('crafeed', 0.78, 0.6, 0.22, 'cut-out', 'studio'),
            S('vh', 0.5, 0.75, 0.9, 'styled vignette', 'outdoor')
        ]
    },
    electronics: {
        label: 'Electronics',
        sources: [
            S('crafeed', 0.12, 0.45, 0.2, 'hero angle', 'studio'),
            S('crafeed', 0.88, 0.4, 0.2, 'hero angle', 'studio'),
            S('crafeed', 0.55, 0.5, 0.24, 'in use', 'studio'),
            S('shein', 0.47, 0.3, 0.18, 'in use', 'at-home'),
            S('sneakers', 0.6, 0.6, 0.3, 'in use', 'street'),
            S('sneakers', 0.68, 0.3, 0.32, 'hero angle', 'street')
        ]
    },
    food: {
        label: 'Food',
        sources: [
            S('crafeed', 0.49, 0.25, 0.2, 'pack shot', 'studio'),
            S('crafeed', 0.77, 0.6, 0.2, 'pack shot', 'studio'),
            S('ethnic', 0.47, 0.82, 0.18, 'fresh ingredients', 'at-home'),
            S('ethnic', 0.62, 0.6, 0.26, 'hand reaching', 'at-home'),
            S('crafeed', 0.3, 0.5, 0.3, 'served and styled', 'studio'),
            S('vh', 0.5, 0.9, 0.6, 'fresh ingredients', 'outdoor')
        ]
    }
};

export const LIGHTS = ['Warm', 'Cool', 'Daylight', 'Low-key'];
export const FRAMES = ['Close', 'Mid', 'Wide'];
export const FRAME_ZOOM = { Close: 1.7, Mid: 1.25, Wide: 1 };

// How each light is shown on a tile: a CSS filter plus a tint laid over it.
export const LIGHT_LOOK = {
    Warm: { filter: 'saturate(1.18) contrast(1.04)', tint: 'rgba(255,110,30,.34)', blend: 'soft-light' },
    Cool: { filter: 'saturate(.78) brightness(1.02)', tint: 'rgba(80,130,190,.38)', blend: 'soft-light' },
    Daylight: { filter: 'brightness(1.12) saturate(.92) contrast(.92)', tint: 'rgba(255,248,235,.12)', blend: 'screen' },
    'Low-key': { filter: 'brightness(.62) contrast(1.3) saturate(1.05)', tint: 'rgba(31,5,4,.3)', blend: 'multiply' }
};

export const OUTCOMES = [
    { key: 'sales', label: 'More sales', noun: 'product page', metric: 'conversion' },
    { key: 'eyeballs', label: 'More eyeballs', noun: 'feed', metric: 'thumb-stops' },
    { key: 'drop', label: 'A new drop', noun: 'drop', metric: 'first-week sell-through' },
    { key: 'refresh', label: 'A refresh', noun: 'refresh', metric: 'lift over the old images' }
];

// ---- The loop's eight stations -----------------------------------------------------------------
export const STATIONS = [
    { k: 'Brief', line: 'The goal becomes a brief: the product, the outcome, and what The Warehouse already knows works.' },
    { k: 'Generate', line: 'Sloosh, the creative harness, makes the batch: every variant built around the exact product.' },
    { k: 'AI QC 1', line: 'The first AI check: is the product exact? Fabric, fit, colour, label, face.' },
    { k: 'AI QC 2', line: 'The second AI check: is it on brand, on spec, and clean at every size it will be seen?' },
    { k: 'Human', line: 'A person looks at every image before it leaves. Taste is the last gate.' },
    { k: 'Publish', line: 'Approved images go live in batches, to your site, marketplaces and feeds.' },
    { k: 'Measure', line: null },
    { k: 'Remember', line: 'The Warehouse keeps every SKU, every test and every win, so the next brief starts smarter.' }
];

export const measureLine = (g) => g < 0.5
    ? 'The loop reads what sells: add-to-carts, conversion, returns, page by page.'
    : 'The loop reads what gets seen: thumb-stops, clicks, saves and shares, post by post.';

export const DOORS = [
    { k: 'Refresh', img: crop('catalog', ...cell(4)), line: 'Your current catalog, made new: same products, sharper pictures, everywhere they are sold.' },
    { k: 'New drop', img: crop('derby', 0.5, 0.45, 0.7), line: 'A launch catalogued before the stock lands: every SKU, every angle, live on the day.' },
    { k: 'Hundreds of tests', img: crop('crafeed', 0.55, 0.45, 0.4), line: 'Several hundred image tests at once, to find precisely which pictures make your brand convert.' }
];
