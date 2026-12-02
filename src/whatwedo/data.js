// The data of /what-we-do's pictures (the new drop's SKU, the Warehouse's story): the site's own garments (the posters of the home's rail,
// public/wardrobe/<slug>.webp, transparent stills; titles and fabrics from wardrobe.json) and the
// example traits the memory files them under. The traits are illustrative, chosen to be true of
// what is in each picture (looked at poster by poster).

export const GARMENTS = [
    { slug: 'trench', title: 'Pinstripe trench', fabric: 'Wool twill, chalk pinstripe' },
    { slug: 'satin-dress', title: 'Duchess satin gown', fabric: 'Ivory duchess satin' },
    { slug: 'bomber', title: 'Twill bomber', fabric: 'Heavyweight cotton twill' },
    { slug: 'maxi-dress', title: 'Breeze jersey maxi', fabric: 'Lavender-grey matte jersey' },
    { slug: 'puffer-gloss', title: 'Liquid puffer', fabric: 'Wet-look nylon, lime cords' },
    { slug: 'wide-pants', title: 'Python wide-legs', fabric: 'Snake-print coated leather' },
    { slug: 'swirl-dress', title: 'Spiral rib midi', fabric: 'Chocolate fine-rib knit' },
    { slug: 'hood-puffer', title: 'Heated hood puffer', fabric: 'Down-filled nylon, heated lining' }
].map((g, i) => ({ ...g, src: `/wardrobe/${g.slug}.webp`, sku: `SKU ${String(101 + i * 7).padStart(4, '0')}` }));

export const bySlug = Object.fromEntries(GARMENTS.map((g) => [g.slug, g]));

// ids: the garments a trait is true of
export const TRAITS = [
    { id: 'outer', label: 'Outerwear', icon: 'hanger', ids: ['trench', 'bomber', 'puffer-gloss', 'hood-puffer'] },
    { id: 'drape', label: 'Soft drape', icon: 'wave', ids: ['satin-dress', 'maxi-dress', 'swirl-dress'] },
    { id: 'cream', label: 'Cream tones', icon: 'tone', ids: ['satin-dress', 'bomber', 'hood-puffer'] },
    { id: 'sheen', label: 'Sheen', icon: 'spark', ids: ['satin-dress', 'puffer-gloss', 'wide-pants'] },
    { id: 'pattern', label: 'Bold pattern', icon: 'print', ids: ['trench', 'wide-pants'] },
    { id: 'earth', label: 'Earth browns', icon: 'leaf', ids: ['trench', 'swirl-dress'] }
];

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (t) => Math.max(0, Math.min(1, t));
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
