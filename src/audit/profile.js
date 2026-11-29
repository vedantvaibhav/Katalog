// Turns what the pictures measure, and the six answers, into a feeling, three directions and a loop.
// Always positive: everything reads as what the catalog owns and where it can go next.

export const QUESTIONS = [
    { key: 'category', q: 'What do you sell?', options: ['Apparel', 'Beauty', 'Home', 'Electronics', 'Food', 'Other'] },
    { key: 'goal', q: 'What do you want most?', options: ['More sales', 'More eyeballs', 'Both'] },
    { key: 'cadence', q: 'How often do you drop?', options: ['Weekly', 'Monthly', 'Seasonal'] },
    { key: 'skus', q: 'New SKUs a month?', options: ['<100', '100-1,000', '1,000-5,000', '5,000+'] },
    { key: 'channel', q: 'Where do you sell most?', options: ['Own site', 'Marketplaces', 'Social', 'Retail'] },
    { key: 'feeling', q: 'How should people feel?', options: ['Joy', 'Trust', 'Desire', 'Calm', 'Wonder', 'Belonging'] }
];

export const FEELINGS = ['Joy', 'Trust', 'Desire', 'Calm', 'Wonder', 'Belonging'];

export const FEELING_LINE = {
    Joy: 'warm, bright, full of energy',
    Trust: 'clear, steady, quietly sure of itself',
    Desire: 'deep, rich, a little mysterious',
    Calm: 'soft, cool, easy to breathe in',
    Wonder: 'airy, luminous, open to the sky',
    Belonging: 'warm, lived-in, among friends'
};

const c = (v) => Math.min(1, Math.max(0, v));

// warm + saturated → joy; cool + soft → calm and trust; dark + contrast → desire;
// bright + airy → wonder; warm + lived-in scenes → belonging.
export function emotionScores(agg) {
    const a = agg.avg;
    const warm = c(0.5 + a.warmth * 3.2), cool = 1 - warm;
    const bright = c((a.brightness - 0.25) / 0.6), dark = 1 - bright;
    const sat = c(a.saturation / 0.45), soft = 1 - sat;
    const con = c(a.contrast / 0.55);
    const airy = c(1 - a.fill * 1.1);
    const consistent = (agg.framing + agg.light + agg.background) / 3;
    const raw = {
        Joy: 0.4 * warm + 0.35 * sat + 0.25 * bright,
        Trust: 0.35 * consistent + 0.25 * a.uniformity + 0.2 * soft + 0.2 * cool * 0.6 + 0.12,
        Desire: 0.4 * dark + 0.35 * con + 0.25 * sat * warm,
        Calm: 0.35 * soft + 0.25 * cool + 0.25 * (1 - con) + 0.15 * bright,
        Wonder: 0.4 * bright + 0.3 * airy + 0.3 * agg.variety,
        Belonging: 0.35 * warm + 0.3 * (1 - a.uniformity) + 0.2 * agg.variety + 0.15 * (1 - Math.abs(a.brightness - 0.5) * 2)
    };
    // stretch so the map has shape: the lowest sits at 0.25, the highest at 1
    const vals = Object.values(raw), lo = Math.min(...vals), hi = Math.max(...vals);
    const out = {};
    for (const k of FEELINGS) out[k] = 0.25 + 0.75 * (hi > lo ? (raw[k] - lo) / (hi - lo) : 0.5);
    return out;
}

export function topFeelings(scores) {
    return Object.entries(scores).sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

const level = (v) => (v > 0.78 ? 'signature' : v > 0.58 ? 'steady' : v > 0.38 ? 'free' : 'open');
export const LEVEL_WORD = {
    signature: 'Your signature',
    steady: 'Steady and recognisable',
    free: 'Free-spirited',
    open: 'Wide open to play'
};

export function consistencyLines(agg) {
    const f = level(agg.framing), l = level(agg.light), b = level(agg.background);
    return [
        { key: 'Framing', v: agg.framing, word: LEVEL_WORD[f],
            line: f === 'signature' || f === 'steady' ? `${agg.topAspect.count} of ${agg.n} share one shape (${agg.topAspect.name.toLowerCase()}). People learn your grid fast.`
                : 'Many shapes in play. One house crop would let every product sit in the grid the same way.' },
        { key: 'Light', v: agg.light, word: LEVEL_WORD[l],
            line: l === 'signature' || l === 'steady' ? 'Your light carries from picture to picture. It already feels like one world.'
                : 'Your light changes from shot to shot. One house light is the quickest next move.' },
        { key: 'Background', v: agg.background, word: LEVEL_WORD[b],
            line: b === 'signature' || b === 'steady' ? 'Your backgrounds hold together, so the product does the talking.'
                : 'Lots of settings. A backdrop of your own would turn variety into a look.' }
    ];
}

export function paletteMood(agg) {
    const a = agg.avg;
    const t = a.warmth > 0.04 ? 'warm' : a.warmth < -0.02 ? 'cool' : 'neutral';
    const s = a.saturation > 0.3 ? 'vivid' : a.saturation > 0.15 ? 'rich' : 'soft';
    const b = a.brightness > 0.62 ? 'light' : a.brightness < 0.38 ? 'low-lit' : 'mid-tone';
    const names = {
        'warm vivid': 'Sunlit and bold', 'warm rich': 'Ember and earth', 'warm soft': 'Sand and skin',
        'cool vivid': 'Electric and crisp', 'cool rich': 'Ink and sea', 'cool soft': 'Mist and stone',
        'neutral vivid': 'Pop on paper', 'neutral rich': 'Gallery tones', 'neutral soft': 'Quiet neutrals'
    };
    return { name: names[`${t} ${s}`], words: [t, s, b] };
}

// Each picture's blend: sharp, big enough, a clean read of the product, good light, and close to the feeling wanted.
export function rankPictures(items, feeling) {
    const pull = {
        Joy: (it) => it.warmth * 2 + it.saturation, Trust: (it) => it.uniformity - it.saturation * 0.5,
        Desire: (it) => it.contrast - it.brightness * 0.6, Calm: (it) => 1 - it.saturation - it.contrast * 0.5,
        Wonder: (it) => it.brightness + (1 - it.fill) * 0.5, Belonging: (it) => it.warmth * 2 + (1 - it.uniformity) * 0.5
    }[feeling] || (() => 0);
    return items.map((it, i) => {
        const res = Math.min(1, it.megapixels / 1.5);
        const fillGood = 1 - Math.abs(it.fill - 0.62) * 1.4;
        const lightGood = 1 - Math.abs(it.brightness - 0.55) * 1.2 + Math.min(it.contrast, 0.5) * 0.6;
        const score = it.sharpness * 1.3 + res * 0.6 + fillGood * 0.8 + lightGood * 0.6 + pull(it) * 0.5;
        const why = [];
        if (it.sharpness > 0.6) why.push('crisp detail');
        if (fillGood > 0.7) why.push('product owns the frame');
        if (it.uniformity > 0.7) why.push('clean backdrop');
        if (it.saturation > 0.3) why.push('colour that pops');
        if (it.contrast > 0.35) why.push('confident light');
        if (!why.length) why.push('a strong read of the product');
        return { i, score, why: why.slice(0, 2) };
    }).sort((a, b) => b.score - a.score);
}

export const RECIPE = {
    Joy: { look: 'saturated colour-block backdrops and one hard, sunny light', short: 'colour-block sun' },
    Trust: { look: 'one clean seamless, soft even light and the same crop every time', short: 'clean seamless' },
    Desire: { look: 'deep shadow, one sculpting light and rich close-ups of texture', short: 'low-key sculpt' },
    Calm: { look: 'soft daylight, tonal backdrops and plenty of quiet space', short: 'tonal daylight' },
    Wonder: { look: 'airy skies, light pouring in, the product floating in space', short: 'open air' },
    Belonging: { look: 'real places, warm light and products in hands and homes', short: 'lived-in scenes' }
};

const LAUNCH = {
    Apparel: 'an on-location lookbook for one drop, shot as a story across a single day',
    Beauty: 'macro textures and swatches as heroes, the product as the jewel',
    Home: 'room scenes that change with the season, the product as the anchor',
    Electronics: 'the product in use after dark, light from its own screen and edges',
    Food: 'a table scene for one moment, hands reaching in, steam and crumbs',
    Other: 'the hero product in a world of its own, built around one bold object'
};

const METRIC = { 'More sales': 'conversion', 'More eyeballs': 'click-through and saves', Both: 'click-through, then conversion' };
const WHERE = { 'Own site': 'on your product pages', Marketplaces: 'as your marketplace main image', Social: 'in your social feed and ads', Retail: 'in your retail partners’ listings' };

export function directions(agg, answers, today) {
    const goal = METRIC[answers.goal] || 'conversion';
    const where = WHERE[answers.channel] || 'where you sell';
    const strongest = consistencyLines(agg).sort((a, b) => b.v - a.v)[0];
    const r = RECIPE[answers.feeling] || RECIPE.Joy;
    return [
        { key: 'A', title: 'Accelerate', line: `Keep what you own (${strongest.key.toLowerCase()} and a ${today.toLowerCase()} feel) and make it sharper and more of it.`,
            test: `Refresh your top 20 SKUs in your exact look, tightened. Run them against today’s images ${where}; measure ${goal}.` },
        { key: 'B', title: 'Try something new', line: `Lean into ${answers.feeling.toLowerCase()}: ${r.look}.`,
            test: `Shoot 10 SKUs three ways in a ${r.short} look. Split traffic ${where} for two weeks; keep the winner.` },
        { key: 'C', title: 'Launch with a different look', line: `Own one moment: ${LAUNCH[answers.category] || LAUNCH.Other}.`,
            test: `Give your next drop its own world. Test it against your house look on the first 48 hours of ${goal}.` }
    ];
}

const SKU_MID = { '<100': 60, '100-1,000': 500, '1,000-5,000': 2500, '5,000+': 5000 };
const TEST_BASE = { '<100': 200, '100-1,000': 300, '1,000-5,000': 500, '5,000+': 800 };
const CAD = { Weekly: { drops: 4, f: 1.25, word: 'every week' }, Monthly: { drops: 1, f: 1, word: 'every month' }, Seasonal: { drops: 0.34, f: 0.8, word: 'every season' } };

// Our estimate, sized from their SKUs and cadence. Five images a SKU, as in the SHEIN work.
export function loopSize(answers) {
    const sku = SKU_MID[answers.skus] || 500;
    const cad = CAD[answers.cadence] || CAD.Monthly;
    const images = sku * 5;
    const refresh = Math.max(10, Math.round(Math.min(sku * 0.2, 1000) / 10) * 10);
    const tests = Math.round(((TEST_BASE[answers.skus] || 300) * cad.f) / 50) * 50;
    return { sku, images, refresh, tests, cadenceWord: cad.word };
}

export function summaryText(r) {
    const d = r.directions.map((x) => `${x.key}. ${x.title}: ${x.test}`).join('\n');
    return `My catalog feels like ${r.today.toUpperCase()}: ${FEELING_LINE[r.today]}.\n` +
        `Palette: ${r.mood.name} (${r.palette.map((p) => p.hex).join(' ')}).\n` +
        `Heading towards: ${r.answers.feeling}.\n\nThree directions:\n${d}\n\n` +
        `The loop: a refresh of ${r.loop.refresh} hero SKUs, a new drop ${r.loop.cadenceWord}, and ${r.loop.tests} image tests a month to find what converts.\n` +
        `Read in my browser by catalog@ktlg. ${location.origin}/audit`;
}
