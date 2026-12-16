// The pages: Work, a case study and Get in touch (How it works is its own page now). They share
// one white sheet: the headline on the left with a short paragraph under it (the owner always
// wants the main text on the left), cards and cells below, the band (on a field of dots)
// and the footer card at the foot. The sheet comes up over the home page quickly; between two
// pages the old one fades out and the new one fades in; going home the sheet drops away.
//
// Work's cards and each case study's page are made from src/cases.js. The rest is in
// index.html, one <section data-page> each. A link with data-go="work" (or "home", or
// "work/shein") goes there, and the address keeps up
// (#/work/shein), so any page can be linked to. The journal is its own page again (/journal).

import { BRANDS } from './brands.js';
import { CASES, bySlug } from './cases.js';
import { mountDotField } from './shared/dot-field.js';
import { addNavIcons } from './shared/nav-icons.js';
import { startRgbHover } from './shared/rgb-hover.js';
import { footSnap } from './shared/foot-snap.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');

/** How long a page takes to fade out before the next fades in: `.scroller` in site.css. */
const SWAP = 250;
/** How long the studio takes to rise over the sheet, going home: `home-rising` in site.css. */
const LEAVE = 700;
/** How long the sheet takes to come up over the home page: `wave-in` in site.css. */
const WAVE = 700;
/** How long what is in view on a page reached from another stays plain: until it has been seen. */
const PLAIN = 400;
/** What rises over the sheet going home: `body.home-rising` in site.css. */
const HOME_RISING = '.home-top, #hero, .home-sheet, .home-sheet + .foot';
// what a sheet covers is made inert, so Tab and Shift+Tab stay in the sheet and focus cannot
// scroll the covered home. The top (logo, nav, Menu) is the exception while the phone's full-screen
// menu is open: that menu lives in it
const HOME_COVERED = '#hero, .home-sheet, .home-sheet + .foot';
const coverHome = (on, menuOpen = false) => {
    for (const el of document.querySelectorAll(HOME_COVERED)) el.toggleAttribute('inert', on);
    document.querySelector('.home-top')?.toggleAttribute('inert', on && !menuOpen);
};

/** The country codes the phone field offers: India first, then by name. */
const COUNTRIES = [
    ['IN', 'India', '+91'], ['AU', 'Australia', '+61'], ['BH', 'Bahrain', '+973'], ['BD', 'Bangladesh', '+880'],
    ['BR', 'Brazil', '+55'], ['CA', 'Canada', '+1'], ['CN', 'China', '+86'], ['EG', 'Egypt', '+20'],
    ['FR', 'France', '+33'], ['DE', 'Germany', '+49'], ['HK', 'Hong Kong', '+852'], ['ID', 'Indonesia', '+62'],
    ['IE', 'Ireland', '+353'], ['IL', 'Israel', '+972'], ['IT', 'Italy', '+39'], ['JP', 'Japan', '+81'],
    ['KE', 'Kenya', '+254'], ['KW', 'Kuwait', '+965'], ['MY', 'Malaysia', '+60'], ['MX', 'Mexico', '+52'],
    ['NP', 'Nepal', '+977'], ['NL', 'Netherlands', '+31'], ['NZ', 'New Zealand', '+64'], ['NG', 'Nigeria', '+234'],
    ['OM', 'Oman', '+968'], ['PH', 'Philippines', '+63'], ['QA', 'Qatar', '+974'], ['SA', 'Saudi Arabia', '+966'],
    ['SG', 'Singapore', '+65'], ['ZA', 'South Africa', '+27'], ['KR', 'South Korea', '+82'], ['ES', 'Spain', '+34'],
    ['LK', 'Sri Lanka', '+94'], ['SE', 'Sweden', '+46'], ['CH', 'Switzerland', '+41'], ['TH', 'Thailand', '+66'],
    ['TR', 'Turkey', '+90'], ['AE', 'United Arab Emirates', '+971'], ['GB', 'United Kingdom', '+44'],
    ['US', 'United States', '+1'], ['VN', 'Vietnam', '+84']
];

/** The eight logos under Get in touch's heading: files in src/brands.js (public/brands/<file>.png). */
const CONTACT_BRANDS = ['shein', 'celio', 'van-heusen', 'calvin-klein', 'tommy-hilfiger', 'gap', 'myntra', 'ajio'];

/**
 * Get in touch's logo cells change now and then (the owner, 2 Dec 2026: "at some point some block
 * would change to a different logo"): every 1.4 to 3.6 s, one cell (never the one that just changed)
 * swaps its logo for a brand not on show, from all of src/brands.js. Uneven on purpose: the wait
 * and the cell are both random. Only while the grid is on screen and the tab is in view; not with
 * reduced motion. The new logo is loaded before the old one leaves, so a cell is never empty.
 */
/** A brand's logo for a cell. Every logo gets about the same area (--s is the square root of its
 *  width over its height), so a long wordmark and a square mark weigh the same. */
const brandLogo = ([file, name, w, h], cls = '', lazy = false) =>
    `<img${cls ? ` class="${cls}"` : ''} src="/brands/${file}.png" alt="${name}" width="${w}" height="${h}" style="--s:${Math.sqrt(w / h).toFixed(3)}"${lazy ? ' loading="lazy"' : ''} draggable="false">`;

function startBrandSwap(list) {
    if (REDUCED.matches) return;
    const logo = (brand, cls = '') => brandLogo(brand, cls);
    let timer = 0, visible = false, last = -1;
    const shown = () => [...list.querySelectorAll('li > img:not(.leaving)')].map(i => i.getAttribute('src'));
    const tick = async () => {
        timer = 0;
        const cells = [...list.children];
        if (!cells.length) return;
        let i;
        do i = Math.floor(Math.random() * cells.length); while (cells.length > 1 && i === last);
        last = i;
        const on = shown();
        const pool = BRANDS.filter(b => !on.includes(`/brands/${b[0]}.png`));
        const next = pool[Math.floor(Math.random() * pool.length)];
        if (next) {
            const pre = new Image(); pre.src = `/brands/${next[0]}.png`;
            try { await pre.decode(); } catch { /* shown anyway */ }
            const cell = cells[i], old = cell.querySelector('img:not(.leaving)');
            old?.classList.add('leaving');
            setTimeout(() => {
                old?.remove();
                cell.insertAdjacentHTML('beforeend', logo(next, 'arriving'));
            }, 260);
        }
        schedule();
    };
    const schedule = () => {
        clearTimeout(timer); timer = 0;
        if (visible && !document.hidden) timer = setTimeout(tick, 1400 + Math.random() * 2200);
    };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }).observe(list);
    document.addEventListener('visibilitychange', schedule);
}

/** What a required field on Get in touch says when it is left empty. */
const MISSING = { fullName: 'Add your name', workEmail: 'Add your email', companyName: 'Add your company' };

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The pieces a case study's card and its page share. */
const tags = (c) => `<span class="tags">${c.tags.map(t => `<span class="pill">${esc(t)}</span>`).join('')}</span>`;
const LINK_ARROW = '<span aria-hidden="true">&#8627;</span>';
const shot = (c, lazy) => `<img src="${c.image}" alt="${esc(c.alt)}" style="object-position:${c.pos}"${lazy ? ' loading="lazy"' : ''}>`;
const link = (c) => `href="#/work/${c.slug}" data-go="work/${c.slug}"`;
/** The page a route belongs under in the nav: 'work/shein' is under 'work'. */
const top = (route) => route.split('/')[0];



// ---- number tickers -------------------------------------------------------------------------
// A figure such as '5,000+', '2.9–7.9M' or '104 → 67' counts up from nought when it is first
// seen, keeping its own commas, decimals and everything round the numbers.
const NUMBER = /(\d[\d,]*(?:\.\d+)?)/;
const formatLike = (sample, value) => {
    const decimals = (sample.split('.')[1] || '').length;
    return sample.includes(',')
        ? value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : value.toFixed(decimals);
};
/** The figure at a fraction of the way up (0: all its numbers at nought, 1: as written). */
const tickAt = (text, t) => text.split(NUMBER).map((part, i) => (i % 2 ? formatLike(part, Number(part.replace(/,/g, '')) * t) : part)).join('');
const ticks = (text) => NUMBER.test(text) && !REDUCED.matches;
/** The figure as it first shows: at nought if it will tick, as written if not (reduced motion). The
 * home's numbers (src/home/sections.js) start from it too. */
export const ticked = (text) => (ticks(text) ? tickAt(text, 0) : text);
const tickAttrs = (text) => (ticks(text) ? ` data-tick="${esc(text)}" aria-label="${esc(text)}"` : '');
export const runTick = (node) => {
    const text = node.dataset.tick;
    delete node.dataset.tick;
    const started = performance.now();
    const step = (now) => {
        const t = Math.min(1, (now - started) / 1500);
        node.textContent = tickAt(text, 1 - (1 - t) ** 4);
        if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
};

/**
 * Work's cards: the picture with what the work was laid on it as glass pills, the name, one line
 * (no number: the owner found the title said enough). The home's work section shows a few of them.
 *
 * @param {string[]} [slugs] - The cases to show, in this order; every case when left out.
 */
export const workRows = (slugs) => (slugs ? slugs.map(bySlug).filter(Boolean) : CASES).map((c, i) => `
    <a class="case rise" style="--i:${i % 3}" ${link(c)}>
        <span class="shot">${shot(c, i > 2)}${tags(c)}</span>
        <span class="name"><span>${esc(c.name)}</span><span class="arr" aria-hidden="true">&rarr;</span></span>
        <span class="line">${esc(c.title)}</span>
    </a>`).join('');

/** A case study's own page, after Ramp's customer stories (the owner's reference): the picture
 * full width with the headline and three numbers on it; then the story in a reading column on the
 * left and the facts in a sticky column on the right; then the next case study. The top bar shows
 * only the way back (site.css: body.on-case). */
const casePage = (c) => {
    const next = CASES[(CASES.indexOf(c) + 1) % CASES.length];
    const stat = ([n, what]) => `<div class="cs-stat"><b${tickAttrs(n)}>${esc(ticked(n))}</b><span>${esc(what)}</span></div>`;
    return `
    <div class="cs-hero rise">
        ${shot(c, false)}
        <div class="cs-hero-copy">
            <p class="cs-brand">${esc(c.name)}</p>
            <h1>${esc(c.title)}</h1>
            <div class="cs-stats">${c.stats.slice(0, 3).map(stat).join('')}</div>
        </div>
    </div>
    <div class="cs-body">
        <article class="cs-main">
            <p class="cs-lead rise">${esc(c.intro)}</p>
            <section class="cs-part rise"><p class="cs-label">The brief</p><h2>What had to change</h2><p>${esc(c.challenge)}</p></section>
            <section class="cs-part rise"><p class="cs-label">What we did</p><h2>How the loop was built</h2><div class="did">${c.did.map(([name, line]) => `<div><span class="name">${esc(name)}</span><span class="line">${esc(line)}</span></div>`).join('')}</div></section>
            <section class="cs-part rise"><p class="cs-label">The result</p><h2>What came out</h2><p>${esc(c.result)}</p>${c.stats[3] ? `<div class="cs-more">${stat(c.stats[3])}</div>` : ''}</section>
        </article>
        <aside class="cs-side">
            <dl class="cs-facts">${c.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>The work</dt><dd>${tags(c)}</dd></div></dl>
            <div class="cs-cta"><canvas class="cs-cta-dots" aria-hidden="true"></canvas><p class="cs-cta-h">Want this for your brand?</p><p class="cs-cta-p">Send us one product. We&rsquo;ll make its first challengers and race them against what you run today.</p><a class="cta-pill" href="#/contact" data-go="contact"><span>Book a call</span><span class="chip" aria-hidden="true"><svg viewBox="0 0 16 14"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a></div>
        </aside>
    </div>
    <a class="block next rise" ${link(next)}>
        <span class="shot">${shot(next, true)}</span>
        <span class="info"><span class="quiet">Next case study</span><span class="name">${esc(next.name)}</span><span class="link">${LINK_ARROW} Read the case study</span></span>
    </a>`;
};

/**
 * The country code beside the phone number: a button that opens our own list, in place of the
 * browser's, which cannot be styled. Arrow keys move through it, a letter jumps to a country.
 *
 * @param {HTMLElement} root - The .picker: a button, an empty list and a hidden input.
 */
const picker = (root) => {
    const button = root.querySelector('button');
    const list = root.querySelector('ul');
    const value = root.querySelector('input');
    list.innerHTML = COUNTRIES.map(([iso, name, code]) => `<li role="option" tabindex="-1" data-iso="${iso}" aria-selected="${iso === value.value}">${name}<span>${code}</span></li>`).join('');
    const options = [...list.children];

    const close = (refocus) => {
        if (list.hidden) return;
        list.hidden = true;
        button.setAttribute('aria-expanded', 'false');
        if (refocus) button.focus();
    };
    const open = () => {
        list.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        const chosen = options.find(o => o.getAttribute('aria-selected') === 'true') ?? options[0];
        chosen.focus({ preventScroll: true });
        list.scrollTop = chosen.offsetTop - list.clientHeight / 2 + chosen.offsetHeight / 2;
        list.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const choose = (option) => {
        for (const o of options) o.setAttribute('aria-selected', String(o === option));
        value.value = option.dataset.iso;
        button.firstElementChild.textContent = option.lastElementChild.textContent;
        close(true);
    };

    button.addEventListener('click', () => (list.hidden ? open() : close(true)));
    list.addEventListener('click', (e) => {
        const option = /** @type {HTMLElement} */ (e.target).closest('li');
        if (option) choose(option);
    });
    root.addEventListener('keydown', (e) => {
        if (list.hidden) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
            return;
        }
        const at = options.indexOf(/** @type {HTMLElement} */ (document.activeElement));
        if (e.key === 'Escape') { e.stopPropagation(); close(true); } else if (e.key === 'ArrowDown') { e.preventDefault(); options[Math.min(options.length - 1, at + 1)].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); options[Math.max(0, at - 1)].focus(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (at >= 0) choose(options[at]); } else if (e.key === 'Tab') { close(false); } else if (e.key.length === 1) {
            // a letter: the next country that starts with it
            const letter = e.key.toLowerCase();
            const next = [...options.slice(at + 1), ...options.slice(0, at + 1)].find(o => o.textContent.toLowerCase().startsWith(letter));
            next?.focus();
        }
    });
    document.addEventListener('pointerdown', (e) => {
        if (!root.contains(/** @type {Node} */ (e.target))) close(false);
    });
};

// ---- the home's front door -------------------------------------------------------------------
/**
 * The line over the stage reveals word by word once the loader has gone (site.css times it from
 * --w), its words catch the light in turn on hover, and the two links scramble on hover. While
 * the show runs (the camera going in close by itself), the line steps aside.
 */
const hero = () => {
    const root = document.getElementById('hero');
    if (!root) return;
    let w = 0;
    const split = (node) => {
        for (const child of [...node.childNodes]) {
            if (child.nodeType === Node.TEXT_NODE) {
                const frag = document.createDocumentFragment();
                for (const part of child.textContent.split(/(\s+)/)) {
                    if (!part) continue;
                    if (/^\s+$/.test(part)) { frag.append(' '); continue; }
                    const outer = document.createElement('span');
                    outer.className = 'w';
                    outer.style.setProperty('--w', String(w++));
                    const inner = document.createElement('span');
                    inner.textContent = part;
                    outer.append(inner);
                    frag.append(outer);
                }
                child.replaceWith(frag);
            } else if (child.nodeType === Node.ELEMENT_NODE) {
                // the full stop rides on the last word, an <em> is split inside
                if (child.tagName === 'I') {
                    const last = child.previousElementSibling?.matches?.('.w') ? child.previousElementSibling : null;
                    if (last) { last.firstElementChild.append(child); continue; }
                }
                split(child);
            }
        }
    };
    for (const el of root.querySelectorAll('[data-split]')) split(el);
    root.style.setProperty('--words', String(w));

    // scramble (the design system's ScrambleText): on hover the letters run through the studio's
    // glyphs and settle from left to right. Only the label scrambles, not the number beside it
    const GLYPH = 'KTLG@#/_<>01*+';
    for (const a of root.querySelectorAll('[data-scramble]')) {
        const label = a.querySelector('.lbl') || a;
        const text = label.textContent;
        a.setAttribute('aria-label', text);
        let frame = 0;
        const run = () => {
            if (REDUCED.matches) return;
            cancelAnimationFrame(frame);
            const started = performance.now();
            let last = 0;
            const step = (now) => {
                const t = (now - started) / 520;
                // a new glyph every 45 ms, not every frame, so it reads as letters, not noise
                if (now - last > 45 || t >= 1) {
                    last = now;
                    label.textContent = [...text].map((ch, i) => (ch === ' ' || i / text.length < t * 1.15 - 0.1 ? ch : GLYPH[(Math.random() * GLYPH.length) | 0])).join('');
                }
                if (t < 1) frame = requestAnimationFrame(step); else label.textContent = text;
            };
            frame = requestAnimationFrame(step);
        };
        a.addEventListener('pointerenter', run);
        a.addEventListener('focus', run);
    }
};

export class Pages {
    /** Where we are: 'work', 'contact', 'work/<slug>', or null on the home page. */
    current = null;

    /** Called with true once a page covers the home page, and false as it starts to leave. */
    onChange = null;

    constructor() {
        this.body = document.body;
        this.scroller = document.querySelector('#page .scroller');
        this.sections = new Map([...document.querySelectorAll('#page section[data-page]')].map(s => [s.dataset.page, s]));
        this.sections.get('work').querySelector('.rows').innerHTML = workRows();
        // the chromatic split on every card picture (src/shared/rgb-hover.js)
        startRgbHover();
        // Get in touch: a few of the brands we have worked with, as logos in soft-fill cells under the
        // heading (the owner found the list of all 42 names too much: "you've just named a bunch of things")
        const brandList = document.querySelector('#page .brand-list');
        if (brandList) {
            brandList.innerHTML = CONTACT_BRANDS.map(file => BRANDS.find(b => b[0] === file)).filter(Boolean)
                .map(b => `<li>${brandLogo(b, '', true)}</li>`).join('');
            startBrandSwap(brandList);
        }
        // near the end of a page the scroll settles on the footer, or back off it: on a sheet, and
        // on the home itself, which scrolls as a page now
        footSnap(this.scroller, () => document.querySelector('#page .foot'));
        // (not while a sheet is up: the home under it keeps the place it was left at)
        footSnap(window, () => (this.current ? null : document.querySelector('.home-sheet + .foot')));
        // a small line icon beside each nav link, drawn in on hover (the home's footer too)
        addNavIcons(document.querySelectorAll('#nav a, #page .top nav a, .home-sheet + .foot nav a'));
        // the field of dots behind the band at the foot of every page, and of the home
        for (const dots of document.querySelectorAll('#page .band-dots, .home-sheet .band-dots')) mountDotField(dots);

        // the menu: on phones (and on a page's top bar in a narrow window) the nav as a full-screen sheet
        this.menuButton = document.getElementById('menu');
        this.menuButton?.addEventListener('click', () => this.menu(!this.body.classList.contains('menu-open')));
        for (const b of document.querySelectorAll('.top-menu')) b.addEventListener('click', () => this.menu(true));

        document.addEventListener('click', (e) => {
            const link = /** @type {HTMLElement} */ (e.target).closest?.('[data-go]');
            if (!link) return;
            e.preventDefault();
            this.menu(false);
            this.go(link.dataset.go);
        });
        window.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            if (this.body.classList.contains('menu-open')) { this.menu(false); return; }
            if (!this.current) return;
            this.go(this.current.startsWith('work/') ? 'work' : 'home');
        });

        // a thin orange line along the top of a case study, as far as it has been read
        this.progress = document.createElement('i');
        this.progress.className = 'read-progress';
        this.progress.setAttribute('aria-hidden', 'true');
        document.getElementById('page').prepend(this.progress);
        this.scroller.addEventListener('scroll', () => this._progress(), { passive: true });

        hero();
        window.addEventListener('hashchange', () => this.go(this._fromAddress()));

        // things on a page rise in as they are scrolled to, one after another
        this.seen = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('seen');
                this.seen.unobserve(entry.target);
                for (const n of entry.target.querySelectorAll('[data-tick]')) runTick(n);
            }
            // A thing waits 48px below its place (`.rise` in site.css) and is measured there. With
            // 12px added to the foot of the window it is seen once its own place is 36px in view:
            // enough for something standing at the very foot of a page that does not scroll
        }, { root: this.scroller, rootMargin: '0px 0px 12px 0px' });
        // and on the home's sections, which scroll with the window, the same
        const homeSeen = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('seen');
                homeSeen.unobserve(entry.target);
                for (const n of entry.target.querySelectorAll('[data-tick]')) runTick(n);
            }
        }, { root: null, rootMargin: '0px 0px 12px 0px' });
        // the sections are filled in after this (the work and journal cards), so whatever arrives
        // in them later is watched too
        const homeSheet = document.querySelector('.home-sheet');
        if (homeSheet) {
            const watch = (root) => {
                if (root.matches?.('.rise')) homeSeen.observe(root);
                for (const item of root.querySelectorAll?.('.rise') ?? []) homeSeen.observe(item);
            };
            watch(homeSheet);
            new MutationObserver((records) => {
                for (const r of records) for (const node of r.addedNodes) if (node.nodeType === Node.ELEMENT_NODE) watch(node);
            }).observe(homeSheet, { childList: true, subtree: true });
        }

        // the form goes nowhere yet: it thanks the sender and stops there
        for (const form of document.querySelectorAll('#page form')) {
            // a field left empty or filled in wrong says so under itself, in words (the browser's own
            // bubbles are off: `novalidate`), and stops saying it as soon as it is typed in
            const say = (input, text) => {
                const field = input.closest('.field');
                let note = field.querySelector('.err');
                if (!note) {
                    note = document.createElement('span');
                    note.className = 'err';
                    note.id = `err-${input.name}`;
                    note.setAttribute('aria-live', 'polite');
                    field.append(note);
                    input.setAttribute('aria-describedby', note.id);
                }
                note.textContent = text;
                field.classList.toggle('bad', Boolean(text));
                if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
            };
            form.addEventListener('input', (e) => {
                const input = /** @type {HTMLInputElement} */ (e.target);
                if (input.closest?.('.field.bad')) say(input, '');
            });
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                let first = null;
                for (const input of form.querySelectorAll('input[required]')) {
                    const v = input.validity;
                    const text = v.valid ? '' : v.valueMissing ? MISSING[input.name] ?? 'Fill this in' : 'Check the email, like you@yourbrand.com';
                    say(input, text);
                    if (text) first ??= input;
                }
                if (first) { first.focus(); return; }
                form.classList.add('sent');
            });
        }
        for (const root of document.querySelectorAll('#page .picker')) picker(root);

        const first = this._fromAddress();
        if (first !== 'home') this.go(first, true);
    }

    /** Open or close the menu sheet. */
    menu(open) {
        if (open === this.body.classList.contains('menu-open')) return;
        this.body.classList.toggle('menu-open', open);
        if (this.current !== null) coverHome(true, open);
        if (!this.menuButton) return;
        this.menuButton.setAttribute('aria-expanded', String(open));
        this.menuButton.firstElementChild.textContent = open ? 'Close' : 'Menu';
        if (open) this.menuButton.focus({ preventScroll: true });
    }

    _progress() {
        const max = this.scroller.scrollHeight - this.scroller.clientHeight;
        this.progress.style.transform = `scaleX(${max > 0 ? this.scroller.scrollTop / max : 0})`;
    }

    /** A route's section: 'work/shein' is the case page. */
    _section(route) {
        return route.startsWith('work/') ? 'case' : route;
    }

    _valid(route) {
        if (route.startsWith('work/')) return Boolean(bySlug(route.slice(5)));
        return route !== 'case' && this.sections.has(route);
    }

    _fromAddress() {
        const route = location.hash.replace(/^#\/?/, '');
        // How it works is its own page now (/how-it-works, with the Warehouse inside it)
        if (route === 'services') { location.replace('/how-it-works'); return 'home'; }
        return this._valid(route) ? route : 'home';
    }

    /**
     * @param {string} route - 'work', 'contact', 'work/<slug>' or 'home'.
     * @param {boolean} [instant] - Without the sheet, as when the address opens on a page.
     */
    go(route, instant = false) {
        const to = this._valid(route) ? route : null;
        if (to === this.current) return;
        const from = this.current;
        this.current = to;
        const hash = to ? `#/${to}` : '';
        if (location.hash !== hash) history.pushState(null, '', hash || location.pathname + location.search);
        for (const a of document.querySelectorAll('[data-go]')) a.classList.toggle('current', top(a.dataset.go) === top(to ?? 'home'));
        clearTimeout(this._timer);
        this.body.classList.remove('swapping');

        if (from === null) {
            // up from the home page, on the wave
            this.body.classList.remove('home-rising');
            this._show(to);
            this.body.classList.toggle('page-instant', instant);
            void this.body.offsetWidth;
            this.body.classList.add('page-open');
            // once the sheet is up the home is covered. This has a timer of its own: going on to
            // another page before the sheet is up must not stop the home being told
            this._cover = setTimeout(() => this.onChange?.(true), instant ? 0 : WAVE);
            // the home is out of reach at once, not when the sheet has finished rising
            coverHome(true);
            // and focus starts in the sheet, so the next Tab is its first link. Not when the address opened on it
            if (!instant) { const h = [...this.sections.values()].find(x => !x.hidden)?.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
        } else if (to === null) {
            // home: the studio slides up over the sheet, the same slide as every way home (site.css
            // `home-rising`); the home is already running under it
            this.body.classList.remove('page-instant');
            clearTimeout(this._cover);
            coverHome(false);
            this.onChange?.(false);
            // the home comes back at the place it was left (it may be scrolled down): what lies above
            // that place is cut away while it rises (--above, site.css), so the sheet shows over its edge
            for (const el of document.querySelectorAll(HOME_RISING)) el.style.setProperty('--above', `${Math.max(0, -el.getBoundingClientRect().top)}px`);
            this.body.classList.add('home-rising');
            this._timer = setTimeout(() => this.body.classList.remove('page-open', 'home-rising'), LEAVE);
        } else {
            // one page to another: out, change, in
            this.body.classList.add('swapping');
            this._timer = setTimeout(() => {
                this._show(to, true);
                this.body.classList.remove('swapping');
            }, SWAP);
        }
    }

    /**
     * @param {string} route - The page to put in the sheet.
     * @param {boolean} [plain] - What is in view is simply there, without rising in.
     */
    _show(route, plain = false) {
        const name = this._section(route);
        if (name === 'case') {
            this.sections.get('case').innerHTML = casePage(bySlug(route.slice(5)));
            // the side card's field of dots (the band's own field, lit all over: the words sit below it)
            this._caseDots?.();
            const dots = this.sections.get('case').querySelector('.cs-cta-dots');
            this._caseDots = dots ? mountDotField(dots, { clear: false, top: 0.6, fps: 30 }) : null;
        }
        for (const [n, section] of this.sections) {
            section.hidden = n !== name;
            if (n !== name) continue;
            section.classList.toggle('plain', plain);
            if (plain) setTimeout(() => section.classList.remove('plain'), PLAIN);
            for (const item of section.querySelectorAll('.rise')) {
                item.classList.remove('seen');
                this.seen.unobserve(item);
                this.seen.observe(item);
            }
            const form = section.querySelector('form');
            form?.classList.remove('sent');
            for (const field of form?.querySelectorAll('.field.bad') ?? []) { field.classList.remove('bad'); field.querySelector('.err').textContent = ''; }
        }
        this.scroller.scrollTop = 0;
        this.body.classList.toggle('on-case', name === 'case');
        this.body.classList.toggle('on-contact', name === 'contact');
        // the way back in the top bar: to Work from a case study, home from Get in touch
        const back = document.querySelector('#page .top-back');
        if (back) {
            const home = name === 'contact';
            back.dataset.go = home ? 'home' : 'work';
            back.setAttribute('href', home ? './' : '#/work');
            back.querySelector('.top-back-label').textContent = home ? 'Home' : 'All work';
        }
        for (const item of this.scroller.querySelectorAll('.band, .foot')) {
            item.classList.remove('seen');
            this.seen.unobserve(item);
            this.seen.observe(item);
        }
        this._progress();
    }
}
