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
// Only the garments rendered in Blender (the owner, 16 Dec 2026: "use the 3Ds we built before. Less
// of these"), four of them, the two big ones at the sides. The ones with orange in them (the bomber's
// old K, the hood puffer's lining) are left out: the accent is green now.

/** @typedef {{ slug: string, kind: 'still'|'garment', x: number, y: number, h: number, depth: number, rot?: number }} Spot */

/** Wide screens: the garment loop at the left, six products round the words. @type {Spot[]} */
export const HERO_WIDE = [
    { slug: 'maxi-dress', kind: 'garment', x: 0.105, y: 0.68, h: 0.52, depth: 1 },
    { slug: 'trench', kind: 'garment', x: 0.895, y: 0.68, h: 0.52, depth: 0.9 },
    { slug: 'puffer-gloss', kind: 'garment', x: 0.1, y: 0.2, h: 0.3, depth: 0.4 },
    { slug: 'satin-dress', kind: 'garment', x: 0.9, y: 0.2, h: 0.3, depth: 0.35 },
];

/** Phones, and any window 3:4 or taller: four products in the box's corners, the words in its
 * middle. @type {Spot[]} */
export const HERO_PHONE = [
    { slug: 'puffer-gloss', kind: 'garment', x: 0.25, y: 0.12, h: 0.2, depth: 0.8 },
    { slug: 'satin-dress', kind: 'garment', x: 0.76, y: 0.12, h: 0.2, depth: 0.4 },
    { slug: 'trench', kind: 'garment', x: 0.75, y: 0.87, h: 0.22, depth: 0.9 },
    { slug: 'maxi-dress', kind: 'garment', x: 0.25, y: 0.87, h: 0.22, depth: 0.55 },
];

/** The phone layout's rule, the same as site.css's and the rest of the site's. */
export const PHONE_QUERY = '(max-width: 760px), (max-aspect-ratio: 3/4)';
