// The home's sections under the hero (v2, 16 Dec 2026): the parts made from data. The rest of each
// section (after variation D, 16 Dec 2026: the moves, the outcomes, the night's log) is written in
// index.html.
//
// - the brands: one line of logos drifting left, the non-fashion brands first (the v2 brief: brands
//   from every aisle, not only clothes), drawn twice so the line comes round without a seam
// - the work: three of Work's own cards (src/pages.js workRows), each opening its case study over
//   the home
//
// The numbers' figures are written in index.html as they read; here they are set back to nought
// so they count up as they arrive (the home's watcher in src/pages.js runs the tick), unless the
// visitor asks for less motion.

import { BRANDS } from '../brands.js';
import { ticked, workRows } from '../pages.js';

/** The line leads with these: brands outside fashion, so the home does not read as a fashion studio. */
const LEAD = ['wakefit', 'nothing-phone', 'cred', 'giva', 'hamleys', 'sonic-lamb', 'narayana-health', 'amazon-basics', 'mothercare', 'gerber', 'story-tv', 'agilitas'];

/** How fast the line drifts, in px a second. */
const DRIFT = 30;

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The brands in the line's order: the lead, then the rest as src/brands.js has them. */
const lineOrder = () => [
    ...LEAD.map(file => BRANDS.find(b => b[0] === file)).filter(Boolean),
    ...BRANDS.filter(b => !LEAD.includes(b[0]))
];

/**
 * One copy of the line. Each logo takes about the same area whatever its shape (--s, the square root
 * of its shape, as on the contact page's logos). The second copy is only there for the seam, so it
 * is hidden from screen readers and its pictures carry no names.
 */
const logoCopy = (hidden) => `<ul class="logo-copy"${hidden ? ' aria-hidden="true"' : ''}>${lineOrder().map(([file, name, w, h]) =>
    // the names in src/brands.js are written for HTML already (R&amp;B)
    `<li><img src="/brands/${file}.png" alt="${hidden ? '' : name}" width="${w}" height="${h}" style="--s:${Math.sqrt(w / h).toFixed(3)}" loading="lazy" decoding="async" draggable="false"></li>`).join('')}</ul>`;



/**
 * Fills the home's sections that are made from data.
 *
 * @param {HTMLElement} root - The home's sheet (.home-sheet), holding the sections.
 */
export function renderSections(root) {
    // the brands: two copies side by side, drifting left by one copy's width and starting again. The
    // time is set from the copy's width, so the line moves at DRIFT px a second at every size
    const line = root.querySelector('[data-sec="brands"] .logo-line');
    if (line) {
        line.innerHTML = `<div class="logo-track">${logoCopy(false)}${logoCopy(true)}</div>`;
        const track = line.firstElementChild;
        const copy = track.firstElementChild;
        const time = () => track.style.setProperty('--drift', `${(copy.getBoundingClientRect().width / DRIFT).toFixed(1)}s`);
        time();
        new ResizeObserver(time).observe(copy);
    }

    const work = root.querySelector('[data-sec="work"] .rows');
    if (work) work.innerHTML = workRows(['shein', 'celio', 'van-heusen']);


    // the numbers start at nought, to count up when they are reached; with reduced motion `ticked`
    // hands the figure back as written, and then nothing ticks
    for (const n of root.querySelectorAll('[data-sec="numbers"] [data-tick]')) {
        const zero = ticked(n.dataset.tick);
        if (zero === n.dataset.tick) delete n.dataset.tick;
        else n.textContent = zero;
    }
}
