// The hero's props (v2, 16 Dec 2026): products floating round the big line on the studio, after
// Ploy's hero, and a garment loop among them. Where each one sits is src/home/layout.js.
//
// A prop is a <figure class="prop"> holding its picture and a soft shadow at the product's own foot
// (site.css .prop). A still bobs on its own clock (still-float); a garment plays its loop over its
// poster, muted, only while the hero is on screen and no sheet covers it. With a fine pointer each
// prop leans toward the pointer, the nearer ones more. With reduced motion nothing moves and the
// garments show their poster.
//
// The props further down the page (Task 5) are the same element, written into index.html.

import { HERO_PHONE, HERO_WIDE, PHONE_QUERY } from './layout.js';

// Safari and every browser on iOS (all WebKit) play HEVC with alpha; the rest play VP9 with alpha
// (as the retired rail did, src/wardrobe.js)
const ua = navigator.userAgent;
const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const safari = /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|Android/.test(ua);
const EXT = iOS || safari ? 'mp4' : 'webm';

/** Where each kind's files are, under public/wardrobe/: a garment's loop, a product from every aisle
 * built in Blender (gen/props/, 16 Dec 2026), a still. */
const DIR = { garment: '', object: 'props/', still: 'products/' };

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const phone = matchMedia(PHONE_QUERY);

/** How far the nearest prop travels with the pointer at the hero's edge, in px. */
const REACH = 18;
/** The ease every moving thing on the site glides on: an exponential, time constant 0.45s. */
const TAU = 0.45;
/** The splash waits this long at most for the posters: a slow one does not hold the page up. */
const WAIT_MS = 3500;

/**
 * @param {{ hero: HTMLElement, looks: object[], base: string }} opts - `looks` is products.json
 *   (for each still's foot and width).
 */
export function startProps({ hero, looks, base }) {
    const layer = hero.querySelector('.hero-props') || hero;
    const bySlug = new Map(looks.map(l => [l.slug, l]));

    let props = [];          // { fig, video, spot, loaded, x, y } for the current layout
    let paused = false;
    let onScreen = true;

    // what the pointer asks for, -1..1 across and down the hero from its middle
    let nx = 0, ny = 0;
    let raf = 0, last = 0;

    function build() {
        for (const p of props) p.video?.removeAttribute('src');
        layer.replaceChildren();
        const spots = phone.matches ? HERO_PHONE : HERO_WIDE;
        props = spots.map((spot, i) => makeProp(spot, i));
        sync();
    }

    function makeProp(spot, i) {
        const look = bySlug.get(spot.slug) || {};
        const fig = document.createElement('figure');
        fig.className = `prop ${spot.kind} wait`;
        fig.dataset.slug = spot.slug;
        const set = (k, v) => fig.style.setProperty(k, v);
        set('--x', spot.x);
        set('--y', spot.y);
        set('--h', spot.h);
        set('--d', spot.depth);
        set('--rot', `${spot.rot || 0}deg`);
        if (look.foot) set('--foot', look.foot);
        if (look.width) set('--wide', look.width);
        // each still on its own clock: a length between 4.6s and 6.4s, started part-way through, so
        // no two ever bob in step (spread by the golden ratio, so the same layout always looks the same)
        const t = (i * 0.618) % 1;
        set('--dur', `${(4.6 + 1.8 * t).toFixed(2)}s`);
        set('--delay', `${(-6.4 * ((i * 0.382 + 0.27) % 1)).toFixed(2)}s`);
        fig.style.zIndex = String(Math.round(spot.depth * 10));

        const shadow = document.createElement('i');
        shadow.className = 'shadow';
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.draggable = false;
        img.src = `${base}wardrobe/${DIR[spot.kind] || ''}${spot.slug}.webp`;
        // a picture that does not come is left out, shadow and all, rather than shown broken
        const loaded = new Promise(resolve => {
            const done = ok => { fig.classList.remove('wait'); if (!ok) fig.classList.add('failed'); resolve(); };
            if (img.complete && img.naturalWidth) done(true);
            else {
                img.addEventListener('load', () => done(true), { once: true });
                img.addEventListener('error', () => done(false), { once: true });
            }
        });
        fig.append(shadow, img);

        let video = null;
        if (spot.kind === 'garment' || spot.kind === 'object') {
            video = document.createElement('video');
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.preload = 'none';
            video.setAttribute('aria-hidden', 'true');
            // the poster stays until the loop is really playing, so nothing blinks
            video.addEventListener('playing', () => fig.classList.add('playing'));
            fig.append(video);
        }
        layer.append(fig);
        return { fig, video, spot, loaded, x: 0, y: 0 };
    }

    /** Plays the garments when they may, stops them when not; starts the pointer when it may. */
    function sync() {
        const play = onScreen && !paused && !document.hidden && !reduced.matches;
        for (const p of props) {
            const v = p.video;
            if (!v) continue;
            if (play) {
                // the loop is fetched the first time it is wanted, not before: it never holds up the splash
                if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = `${base}wardrobe/${DIR[p.spot.kind] || ''}${p.spot.slug}.${EXT}`; }
                if (v.paused) v.play().catch(() => {});
            } else if (!v.paused) v.pause();
        }
        if (reduced.matches) {
            // nothing leans: back to where each one was placed
            for (const p of props) { p.x = p.y = 0; p.fig.style.translate = ''; }
        }
        kick();
    }

    // ---- the pointer: each prop eases toward (pointer − middle) × depth × REACH --------------------
    const moving = () => fine.matches && !reduced.matches && !paused && onScreen;

    function kick() {
        if (!raf && moving()) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }

    function frame(now) {
        raf = 0;
        if (!moving()) return;
        const k = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) / TAU);
        last = now;
        let still = true;
        for (const p of props) {
            const d = p.spot.depth * REACH;
            const tx = nx * d, ty = ny * d;
            p.x += (tx - p.x) * k;
            p.y += (ty - p.y) * k;
            if (Math.abs(tx - p.x) > 0.05 || Math.abs(ty - p.y) > 0.05) still = false;
            p.fig.style.translate = `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`;
        }
        // settled: rest until the pointer moves again
        if (!still) raf = requestAnimationFrame(frame);
    }

    window.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || !moving()) return;
        const r = hero.getBoundingClientRect();
        const clamp = v => Math.max(-1, Math.min(1, v));
        nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2));
        ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2));
        kick();
    }, { passive: true });

    // ---- when they may move: the hero on screen, the tab shown, no sheet over it -------------------
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(hero);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    fine.addEventListener('change', sync);
    // crossing the phone breakpoint: the other layout
    phone.addEventListener('change', build);

    build();

    return {
        /**
         * Resolves once every prop's poster has come (or failed), or after 3.5s, whichever is first.
         * @param {(p: number) => void} [onProgress] - 0..1, as the posters arrive
         */
        ready(onProgress) {
            const list = props;
            let n = 0;
            const each = list.map(p => p.loaded.then(() => onProgress?.(++n / list.length)));
            return Promise.race([
                Promise.all(each).then(() => {}),
                new Promise(resolve => setTimeout(resolve, WAIT_MS)),
            ]);
        },
        /** A sheet covers the home (or has gone): stop the loops and the pointer, or start them again. */
        pause(covered) {
            paused = covered;
            sync();
        },
    };
}

/**
 * The props down the page (written into index.html's panels) drift as their section passes: each
 * eases its `translate` toward (section's centre − the window's centre) × −0.12 × depth, so it
 * lags the scroll a little and settles after it. Runs only while a prop's section is within a
 * screen of view, and sleeps once everything has settled. Not at all with reduced motion.
 * @param {HTMLElement} root - the element holding the sections (.home-sheet)
 * @returns {() => void} stop
 */
export function startDrift(root) {
    const items = [...root.querySelectorAll('.prop.sec')].map(fig => ({
        fig, sec: fig.closest('.home-sec'), depth: parseFloat(fig.dataset.depth) || 0.5, y: 0, near: false,
    }));
    if (!items.length) return () => {};
    let raf = 0, last = 0;

    const io = new IntersectionObserver((entries) => {
        for (const e of entries) for (const it of items) if (it.sec === e.target) it.near = e.isIntersecting;
        kick();
    }, { rootMargin: '100% 0px' });
    for (const sec of new Set(items.map(i => i.sec))) io.observe(sec);

    const active = () => !reduced.matches && !document.hidden;
    function kick() { if (!raf && active() && items.some(i => i.near)) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    function frame(now) {
        raf = 0;
        if (!active()) return;
        const k = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) / TAU);
        last = now;
        const mid = innerHeight / 2;
        let still = true;
        for (const it of items) {
            if (!it.near) continue;
            const r = it.sec.getBoundingClientRect();
            const target = (r.top + r.height / 2 - mid) * -0.12 * it.depth;
            it.y += (target - it.y) * k;
            if (Math.abs(target - it.y) > 0.05) still = false;
            it.fig.style.translate = `0 ${it.y.toFixed(2)}px`;
        }
        // settled and nothing moving: rest until the page scrolls again
        if (!still) raf = requestAnimationFrame(frame);
    }
    function reset() { for (const it of items) { it.y = 0; it.fig.style.translate = ''; } }
    const onChange = () => { if (!active()) reset(); kick(); };

    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick, { passive: true });
    document.addEventListener('visibilitychange', onChange);
    reduced.addEventListener('change', onChange);
    return () => {
        cancelAnimationFrame(raf); raf = 0; io.disconnect(); reset();
        removeEventListener('scroll', kick); removeEventListener('resize', kick);
        document.removeEventListener('visibilitychange', onChange);
        reduced.removeEventListener('change', onChange);
    };
}
