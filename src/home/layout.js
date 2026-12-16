// Where the hero's props float (src/home/props.js), placed by eye at 1440×900 and checked at the
// other sizes in the task's list.
//
// x and y are a prop's centre, as a fraction of the hero's width and height; h is its height (its
// 4:5 frame's), as a fraction of the hero's height. depth runs 0 to 1: 1 is nearest, the one that
// moves most with the pointer and sits on top. rot leans it, in degrees.
//
// The studio is a box now (16 Dec 2026), after Ploy's hero: a big headline across most of its width,
// a line under it and two buttons. The props keep to the box's sides and lower corners, round the
// narrower last line, the sentence and the buttons. The frames are mostly clear air round the product, so
// they may overlap each other's edges and the words' corners a little without the product itself
// coming near the words (the overlap check trims a frame to its product first).
//
// The garments rendered in Blender (the owner, 16 Dec 2026: "use the 3Ds we built before. Less of
// these"); the ones with orange in them (the bomber's old K, the hood puffer's lining) are left out.

/** @typedef {{ slug: string, kind: 'still'|'garment'|'object', x: number, y: number, h: number, depth: number, rot?: number }} Spot */

// After the call (16 Dec 2026) the box is shorter and the line two lines, and the owner asked to
// move "a little bit away from just fashion": two garments at the sides, and round them products
// from every aisle built in Blender (gen/props/: kind 'object'), all bouncing.

/** Wide screens: packed, after Ploy's hero (the owner: "not looking packed like that"). The big
 * ones sit behind the words and run off the box's edges; the words and buttons sit over them. @type {Spot[]} */
export const HERO_WIDE = [
    { slug: 'maxi-dress', kind: 'garment', x: 0.05, y: 0.74, h: 0.66, depth: 1 },
    { slug: 'trench', kind: 'garment', x: 0.955, y: 0.72, h: 0.66, depth: 0.95 },
    { slug: 'protein', kind: 'object', x: 0.2, y: 0.3, h: 0.44, depth: 0.5, rot: -8 },
    { slug: 'headphones', kind: 'object', x: 0.81, y: 0.28, h: 0.46, depth: 0.55, rot: 10 },
    { slug: 'lipstick', kind: 'object', x: 0.055, y: 0.18, h: 0.34, depth: 0.7, rot: -14 },
    { slug: 'perfume', kind: 'object', x: 0.955, y: 0.12, h: 0.3, depth: 0.65, rot: 10 },
    { slug: 'watch', kind: 'object', x: 0.39, y: 0.08, h: 0.24, depth: 0.3, rot: -12 },
    { slug: 'ring', kind: 'object', x: 0.6, y: 0.07, h: 0.24, depth: 0.35, rot: 14 },
    { slug: 'serum', kind: 'object', x: 0.3, y: 0.88, h: 0.34, depth: 0.8, rot: 8 },
    { slug: 'phone', kind: 'object', x: 0.7, y: 0.88, h: 0.38, depth: 0.85, rot: -10 },
];

/** Phones, and any window 3:4 or taller: three across the top, three across the foot, the words in
 * the middle. @type {Spot[]} */
export const HERO_PHONE = [
    { slug: 'lipstick', kind: 'object', x: 0.12, y: 0.12, h: 0.24, depth: 0.6, rot: -14 },
    { slug: 'ring', kind: 'object', x: 0.47, y: 0.08, h: 0.17, depth: 0.4, rot: 12 },
    { slug: 'headphones', kind: 'object', x: 0.84, y: 0.17, h: 0.24, depth: 0.55, rot: 10 },
    { slug: 'protein', kind: 'object', x: 0.12, y: 0.31, h: 0.15, depth: 0.35, rot: -8 },
    { slug: 'serum', kind: 'object', x: 0.85, y: 0.66, h: 0.2, depth: 0.45, rot: 8 },
    { slug: 'perfume', kind: 'object', x: 0.15, y: 0.88, h: 0.24, depth: 0.7, rot: -8 },
    { slug: 'phone', kind: 'object', x: 0.5, y: 0.94, h: 0.2, depth: 0.5 },
    { slug: 'trench', kind: 'garment', x: 0.88, y: 0.9, h: 0.3, depth: 0.9 },
];

/** The phone layout's rule, the same as site.css's and the rest of the site's. */
export const PHONE_QUERY = '(max-width: 760px), (max-aspect-ratio: 3/4)';
