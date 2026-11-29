// The pages: Work, a case study, What we do (the 'services' route) and Get in touch. They share one white sheet. It comes
// up over the home page on a wave; that is the only move with any travel in it. Between two
// pages the old one fades out and the new one fades in, and going home the sheet lifts away on a
// springier wave.
//
// Work's rows and each case study's page are made from src/cases.js, and the brands' logos from
// src/brands.js. The rest is in index.html, one <section data-page> each. A link with data-go="work" (or "home", or "work/shein") goes
// there, and the address keeps up (#/work/shein), so any page can be linked to and reloaded.

import { BRANDS, DRIFTING } from './brands.js';
import { CASES, bySlug } from './cases.js';
import { ENGINES, LOOP } from './shared/copy.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');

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
const ticked = (text) => (ticks(text) ? tickAt(text, 0) : text);
const tickAttrs = (text) => (ticks(text) ? ` data-tick="${esc(text)}" aria-label="${esc(text)}"` : '');
const runTick = (node) => {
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

// ---- what we do ------------------------------------------------------------------------------
/** A small drawing for each of the loop's four moves, each with a motion of its own (site.css). */
const GLYPHS = {
    product: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect class="g-box" x="9" y="9" width="22" height="22"/><circle class="g-dot" cx="20" cy="20" r="2.4"/></svg>',
    goal: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="8"/><circle class="g-pulse" cx="20" cy="20" r="3"/></svg>',
    loops: '<svg viewBox="0 0 40 40" aria-hidden="true"><g class="g-spin"><path d="M31 20a11 11 0 1 1-3.2-7.8"/><path d="M28.6 6.6l-.8 5.6-5.6-.8"/></g></svg>',
    outcomes: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect class="g-bar" x="8" y="10" width="6" height="22"/><rect class="g-bar" x="17" y="10" width="6" height="22"/><rect class="g-bar" x="26" y="10" width="6" height="22"/></svg>'
};
const movesHtml = () => LOOP.map((m, i) => `
    <li class="move" style="--k:${i}">
        <span class="move-top"><b class="move-n">${esc(m.n)}</b><span class="glyph">${GLYPHS[m.key] ?? ''}</span></span>
        <span class="name brand">${esc(m.title)}</span>
        <span class="line">${esc(m.line)}</span>
    </li>`).join('');
const OUTCOMES = [
    ['Refresh', 'The catalog you already have, seen again: new settings, new styling, the product exactly as it is.'],
    ['New drop', 'A new line catalogued as it lands, on-model and in place, with no shoot calendar to wait on.'],
    ['Several hundred tests at once', 'Hundreds of image tests run side by side, to find precisely which imagery makes your brand convert best.']
];
const outcomesHtml = () => OUTCOMES.map(([name, line]) => `<div><span class="name brand">${esc(name)}</span><span class="line">${esc(line)}</span></div>`).join('');
const enginesHtml = () => [...ENGINES.map(e => [e.name, e.line]), ['Two AI QC layers + a human', 'Every image passes two layers of AI quality checks, then a person, before it reaches you.']]
    .map(([name, line], i) => `<div class="engine"><span class="engine-k">${String(i + 1).padStart(2, '0')}</span><span class="name brand">${esc(name)}</span><span class="line">${esc(line)}</span></div>`).join('');

/** Work's rows: the picture on the left; on the right its name, its number under it, two sentences,
 * what the work was, and "Read the case study" across the foot. */
const workRows = () => CASES.map((c, i) => `
    <a class="case rise" style="--i:${Math.min(i, 2)}" ${link(c)}>
        <span class="shot">${shot(c, i > 1)}</span>
        <span class="info">
            <span class="body">
                <span class="name brand">${esc(c.name)}</span>
                <span class="metric"${tickAttrs(c.stat)}>${esc(ticked(c.stat))}</span>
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
    <div class="grid stats4 rise" style="--n:${c.stats.length}">${c.stats.map(([n, what]) => `<div class="stat"><span>${esc(what)}</span><b${tickAttrs(n)}>${esc(ticked(n))}</b></div>`).join('')}</div>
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

    // scramble: the letters run through the studio's glyphs and settle from left to right
    const GLYPH = 'KTLG@#/_<>01*+';
    for (const a of root.querySelectorAll('[data-scramble]')) {
        const text = a.textContent;
        a.setAttribute('aria-label', text);
        let frame = 0;
        const run = () => {
            if (REDUCED.matches) return;
            cancelAnimationFrame(frame);
            const started = performance.now();
            const step = (now) => {
                const t = (now - started) / 420;
                a.textContent = [...text].map((ch, i) => (ch === ' ' || i / text.length < t ? ch : GLYPH[(Math.random() * GLYPH.length) | 0])).join('');
                if (t < 1) frame = requestAnimationFrame(step); else a.textContent = text;
            };
            frame = requestAnimationFrame(step);
        };
        a.addEventListener('pointerenter', run);
        a.addEventListener('focus', run);
    }

    // the show takes the camera in close: let the stage have the screen while it runs
    setInterval(() => document.body.classList.toggle('in-show', Boolean(window.demo?.director?.active)), 500);
};

// ---- the pictures on hover: an RGB split and a ripple, in WebGL --------------------------------
/**
 * One small WebGL canvas, laid over whichever picture the pointer is on (a Work row, a case
 * study's big picture, the next case study). It draws the same picture, cropped as the page crops
 * it, split into its red, green and blue by how fast the pointer moves, with a faint ripple
 * round the pointer. It fades in on enter, out on leave, and stops drawing when it is out.
 * Not on touch screens and not with reduced motion: there the picture is simply the picture.
 */
const hoverFx = () => {
    if (REDUCED.matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
    if (!gl) return;
    const shader = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return sh;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision mediump float;
varying vec2 v;uniform sampler2D t;uniform vec2 res,img,pos,mouse,vel;uniform float strength,time,zoom;
vec2 cover(vec2 uv){float ra=res.x/res.y,ri=img.x/img.y;vec2 s=ra>ri?vec2(1.,ri/ra):vec2(ra/ri,1.);return clamp((1.-s)*pos+uv*s,0.,1.);}
void main(){
  vec2 uv=(v-.5)/zoom+.5;
  vec2 d=uv-mouse;d.x*=res.x/res.y;float dist=length(d);
  vec2 dir=dist>.0001?d/dist:vec2(0.);dir.x*=res.y/res.x;
  uv+=dir*sin(dist*34.-time*5.)*exp(-dist*5.)*.005*strength;
  vec2 shift=(vel*.5+vec2(.0025,.001))*strength;
  float r=texture2D(t,cover(uv+shift)).r;float g=texture2D(t,cover(uv)).g;float b=texture2D(t,cover(uv-shift)).b;
  gl_FragColor=vec4(r,g,b,1.);
}`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['t', 'res', 'img', 'pos', 'mouse', 'vel', 'strength', 'time', 'zoom'].map(n => [n, gl.getUniformLocation(program, n)]));
    const textures = new Map();
    const texture = (img) => {
        if (textures.has(img.currentSrc || img.src)) return textures.get(img.currentSrc || img.src);
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        textures.set(img.currentSrc || img.src, tex);
        return tex;
    };
    const position = (img) => {
        const [x = '50%', y = '50%'] = (img.style.objectPosition || '50% 50%').split(/\s+/);
        return [parseFloat(x) / 100, parseFloat(y) / 100];
    };

    let shot = null, img = null, frame = 0, strength = 0, target = 0;
    const mouse = [0.5, 0.5], aim = [0.5, 0.5], vel = [0, 0];
    const started = performance.now();
    const draw = (now) => {
        frame = 0;
        if (!shot) return;
        strength += (target - strength) * 0.12;
        const nx = mouse[0] + (aim[0] - mouse[0]) * 0.18, ny = mouse[1] + (aim[1] - mouse[1]) * 0.18;
        vel[0] = vel[0] * 0.86 + (nx - mouse[0]) * 0.5;
        vel[1] = vel[1] * 0.86 + (ny - mouse[1]) * 0.5;
        mouse[0] = nx; mouse[1] = ny;
        const dpr = Math.min(1.5, devicePixelRatio || 1);
        const w = Math.round(shot.clientWidth * dpr), h = Math.round(shot.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);
        const zoom = new DOMMatrixReadOnly(getComputedStyle(img).transform === 'none' ? undefined : getComputedStyle(img).transform).a || 1;
        gl.uniform2f(u.res, w, h);
        gl.uniform2f(u.img, img.naturalWidth, img.naturalHeight);
        gl.uniform2f(u.pos, ...position(img));
        gl.uniform2f(u.mouse, mouse[0], mouse[1]);
        gl.uniform2f(u.vel, Math.max(-0.012, Math.min(0.012, vel[0])), Math.max(-0.012, Math.min(0.012, vel[1])));
        gl.uniform1f(u.strength, strength);
        gl.uniform1f(u.time, (now - started) / 1000);
        gl.uniform1f(u.zoom, zoom);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        canvas.style.opacity = String(Math.min(1, strength * 1.4));
        if (target === 0 && strength < 0.02) { canvas.remove(); shot = null; return; }
        frame = requestAnimationFrame(draw);
    };
    const SHOTS = '.case .shot, .next .shot, .hero-shot';
    const hostOf = (el) => el?.closest?.('.case, .next, .hero-shot');
    document.addEventListener('pointerover', (e) => {
        const host = hostOf(e.target);
        if (!host) return;
        const s = host.matches('.hero-shot') ? host : host.querySelector(SHOTS);
        const picture = s?.querySelector('img');
        if (!picture?.complete || !picture.naturalWidth) return;
        if (s !== shot) {
            shot = s; img = picture; strength = 0;
            vel[0] = vel[1] = 0;
            gl.bindTexture(gl.TEXTURE_2D, texture(picture));
            shot.append(canvas);
        }
        target = 1;
        if (!frame) frame = requestAnimationFrame(draw);
    });
    document.addEventListener('pointerout', (e) => {
        const host = hostOf(e.target);
        if (host && !host.contains(/** @type {Node} */ (e.relatedTarget))) target = 0;
    });
    document.addEventListener('pointermove', (e) => {
        if (!shot) return;
        const r = shot.getBoundingClientRect();
        aim[0] = (e.clientX - r.left) / r.width;
        aim[1] = (e.clientY - r.top) / r.height;
    }, { passive: true });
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
        const services = this.sections.get('services');
        services.querySelector('.logos').innerHTML = logoGrid();
        services.querySelector('.moves').innerHTML = movesHtml();
        services.querySelector('.outcomes').innerHTML = outcomesHtml();
        services.querySelector('.engines').innerHTML = enginesHtml();
        services.querySelector('[data-pitch]').textContent = 'We take your product and build it into autonomous loops of cataloging. Four moves, then outcomes you can see.';
        this.sections.get('contact').querySelector('.marquee-track').innerHTML = logoDrift();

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
        hoverFx();
        window.addEventListener('hashchange', () => this.go(this._fromAddress()));

        // things on a page rise in as they are scrolled to, one after another
        this.seen = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('seen');
                this.seen.unobserve(entry.target);
                for (const n of entry.target.querySelectorAll('[data-count]')) this._count(n);
                for (const n of entry.target.querySelectorAll('[data-tick]')) runTick(n);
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

    /** Open or close the menu sheet. */
    menu(open) {
        if (open === this.body.classList.contains('menu-open')) return;
        this.body.classList.toggle('menu-open', open);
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
        this.body.classList.toggle('on-case', name === 'case');
        this._progress();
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
