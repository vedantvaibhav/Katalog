// The pages: Work, a case study, Services and Get in touch. They share one white sheet. It comes
// up over the home page on a wave; that is the only move with any travel in it. Between two
// pages the old one fades out and the new one fades in, and going home the sheet lifts away on a
// springier wave.
//
// Work's rows and each case study's page are made from src/cases.js, and the brands' logos from
// src/brands.js. The rest is in index.html, one <section data-page> each. A link with data-go="work" (or "home", or "work/shein") goes
// there, and the address keeps up (#/work/shein), so any page can be linked to and reloaded.

import { BRANDS, DRIFTING } from './brands.js';
import { CASES, bySlug } from './cases.js';

/** How long a page takes to fade out before the next fades in: `.scroller` in site.css. */
const SWAP = 300;
/** How long the sheet takes to lift away, going home: `wave-out` in site.css. */
const LEAVE = 1150;
/** How long the sheet takes to come up over the home page: `wave-in` in site.css. */
const WAVE = 1350;
/** How long what is in view on a page reached from another stays plain: until it has been seen. */
const PLAIN = 600;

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

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arrow = (w, h, stroke) => `<svg width="${w}" height="${h}" viewBox="0 0 16 14" aria-hidden="true"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ARROW = arrow(34, 30, 1.4);
const GO = arrow(22, 18, 1.6);

/** The pieces a case study's card and its page share. */
const tags = (c) => `<span class="tags">${c.tags.map(t => `<span>${esc(t)}</span>`).join('')}</span>`;
const shot = (c, lazy) => `<img src="${c.image}" alt="${esc(c.alt)}" style="object-position:${c.pos}"${lazy ? ' loading="lazy"' : ''}>`;
const link = (c) => `href="#/work/${c.slug}" data-go="work/${c.slug}"`;
/** The page a route belongs under in the nav: 'work/shein' is under 'work'. */
const top = (route) => route.split('/')[0];

/** The brands, for Services' grid and for the two halves of the line that drifts past on Get in touch. */
const logoGrid = () => BRANDS.map(([file, name]) => `<span><img src="brands/${file}.png" alt="${esc(name)}" loading="lazy"></span>`).join('');
const logoDrift = () => {
    // these carry their size, so the line is its full length before the pictures arrive
    const logo = ([file, name, w, h], hidden) => `<span><img src="brands/${file}.png" alt="${hidden ? '' : esc(name)}" width="${w}" height="${h}" loading="lazy"></span>`;
    const set = (hidden) => `<div class="marquee-set"${hidden ? ' aria-hidden="true"' : ''}>${DRIFTING.map(file => logo(BRANDS.find(b => b[0] === file), hidden)).join('')}</div>`;
    // twice over: the line moves along by one set and starts again, so the two must be the same
    return set(false) + set(true);
};

/** Work's rows: the picture on the left; on the right its name, its number under it, two sentences,
 * what the work was, and "Read the case study" across the foot. */
const workRows = () => CASES.map((c, i) => `
    <a class="case rise" style="--i:${Math.min(i, 2)}" ${link(c)}>
        <span class="shot">${shot(c, i > 1)}</span>
        <span class="info">
            <span class="body">
                <span class="name brand">${esc(c.name)}</span>
                <span class="metric">${esc(c.stat)}</span>
                <span class="intro">${esc(c.intro)}</span>
                ${tags(c)}
            </span>
            <span class="go">Read the case study ${GO}</span>
        </span>
    </a>`).join('');

/** A case study's own page. */
const casePage = (c) => {
    const next = CASES[(CASES.indexOf(c) + 1) % CASES.length];
    return `
    <a class="back rise" href="#/work" data-go="work"><span>&larr;</span> All work</a>
    <div class="head rise">
        <div><h1>${esc(c.name)}<i>.</i></h1><p class="lede">${esc(c.title)}</p></div>
        ${tags(c)}
    </div>
    <div class="grid facts rise" style="--i:1">${c.facts.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <div class="hero-shot rise" style="--i:2">${shot(c, false)}</div>
    <div class="grid stats4 rise" style="--n:${c.stats.length}">${c.stats.map(([n, what]) => `<div class="stat"><span>${esc(what)}</span><b>${esc(n)}</b></div>`).join('')}</div>
    <div class="block split rise"><h2>The brief</h2><p>${esc(c.intro)} ${esc(c.challenge)}</p></div>
    <div class="block split rise"><h2>What we did</h2><div class="grid did">${c.did.map(([name, line]) => `<div><span class="name brand">${esc(name)}</span><span class="line">${esc(line)}</span></div>`).join('')}</div></div>
    <div class="block split rise"><h2>The result</h2><p>${esc(c.result)}</p></div>
    <a class="block next rise" ${link(next)}>
        <span class="shot">${shot(next, true)}</span>
        <span class="info"><span class="line">Next case study</span><span class="name brand">${esc(next.name)}</span><span class="more">Read the case study <span>&rarr;</span></span></span>
    </a>
    <a class="block cta rise" href="#/contact" data-go="contact"><span class="brand">Want this for your brand?</span>${ARROW}</a>`;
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

export class Pages {
    /** Where we are: 'work', 'services', 'contact', 'work/<slug>', or null on the home page. */
    current = null;

    /** Called with true once a page covers the home page, and false as it starts to leave. */
    onChange = null;

    constructor() {
        this.body = document.body;
        this.scroller = document.querySelector('#page .scroller');
        this.sections = new Map([...document.querySelectorAll('#page section[data-page]')].map(s => [s.dataset.page, s]));
        this.sections.get('work').querySelector('.rows').innerHTML = workRows();
        this.sections.get('services').querySelector('.logos').innerHTML = logoGrid();
        this.sections.get('contact').querySelector('.marquee-track').innerHTML = logoDrift();

        document.addEventListener('click', (e) => {
            const link = /** @type {HTMLElement} */ (e.target).closest?.('[data-go]');
            if (!link) return;
            e.preventDefault();
            this.body.classList.remove('menu-open');
            this.go(link.dataset.go);
        });
        window.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape' || !this.current) return;
            this.go(this.current.startsWith('work/') ? 'work' : 'home');
        });
        window.addEventListener('hashchange', () => this.go(this._fromAddress()));

        // things on a page rise in as they are scrolled to, one after another
        this.seen = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('seen');
                this.seen.unobserve(entry.target);
                for (const n of entry.target.querySelectorAll('[data-count]')) this._count(n);
            }
            // A thing waits 48px below its place (`.rise` in site.css) and is measured there. With
            // 12px added to the foot of the window it is seen once its own place is 36px in view:
            // enough for something standing at the very foot of a page that does not scroll
        }, { root: this.scroller, rootMargin: '0px 0px 12px 0px' });

        // the form goes nowhere yet: it thanks the sender and stops there
        for (const form of document.querySelectorAll('#page form')) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                if (!form.checkValidity()) {
                    form.querySelector(':invalid')?.focus();
                    return;
                }
                form.classList.add('sent');
            });
        }
        for (const root of document.querySelectorAll('#page .picker')) picker(root);

        const first = this._fromAddress();
        if (first !== 'home') this.go(first, true);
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
        return this._valid(route) ? route : 'home';
    }

    /**
     * @param {string} route - 'work', 'services', 'contact', 'work/<slug>' or 'home'.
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
            this.body.classList.remove('page-leaving');
            this._show(to);
            this.body.classList.toggle('page-instant', instant);
            void this.body.offsetWidth;
            this.body.classList.add('page-open');
            // once the sheet is up the home is covered. This has a timer of its own: going on to
            // another page before the sheet is up must not stop the home being told
            this._cover = setTimeout(() => this.onChange?.(true), instant ? 0 : WAVE);
        } else if (to === null) {
            // home: the sheet lifts away from the bottom up, over the home, which is already running under it
            this.body.classList.remove('page-instant');
            clearTimeout(this._cover);
            this.onChange?.(false);
            this.body.classList.add('page-leaving');
            this._timer = setTimeout(() => this.body.classList.remove('page-open', 'page-leaving'), LEAVE);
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
        if (name === 'case') this.sections.get('case').innerHTML = casePage(bySlug(route.slice(5)));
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
            section.querySelector('form')?.classList.remove('sent');
        }
        this.scroller.scrollTop = 0;
    }

    /** Count a number up to what it says, when it is first seen. */
    _count(node) {
        const end = Number(node.dataset.count);
        const started = performance.now();
        const step = (now) => {
            const t = Math.min(1, (now - started) / 1400);
            const eased = 1 - (1 - t) ** 4;
            node.textContent = Math.round(end * eased).toLocaleString('en-US');
            if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }
}
