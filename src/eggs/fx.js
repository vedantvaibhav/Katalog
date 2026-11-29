// The terminal's show pieces, each one small and self-cleaning:
//   loopRun(pre)  an ASCII loop: brief → generate → QC → publish → learn, going round
//   testN(n)      n tiny tiles converge on one winner
//   drop()        a "new drop" confetti of tiny garment glyphs
//   refresh()     the page's pictures flash through colour grades
//   pop()         everything briefly glows orange
// Every layer here takes no pointer, so the page under it keeps working.
import { css, el, reduced, Z } from './util.js';

const STUDIO = ['#1f0504', '#8f0f08', '#cc330a', '#eb6312', '#ff5b0f'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const CSS = `
.egg-fx{position:fixed;inset:0;z-index:${Z.fx};pointer-events:none}
.egg-test{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(11,4,3,.8);opacity:0;transition:opacity .4s}
.egg-test.egg-in{opacity:1}
.egg-test-grid{display:grid;gap:2px;width:min(86vw,72vh);aspect-ratio:1}
.egg-tile{border-radius:0;transition:opacity .35s ease,transform .5s cubic-bezier(.2,.7,.1,1),box-shadow .5s;transform:scale(.2);opacity:0}
.egg-tile.egg-in{transform:none;opacity:1}
.egg-tile.egg-out{opacity:.06;transform:scale(.6)}
.egg-tile.egg-win{position:relative;z-index:2;opacity:1;box-shadow:0 0 0 2px #ff5b0f,0 0 60px 10px rgba(255,91,15,.6)}
.egg-test-label{font:500 13px/1.3 Geist,"Helvetica Neue",Arial,sans-serif;color:#f6efe6;letter-spacing:.02em;text-align:center;padding:0 16px}
.egg-test-label b{color:#ff5b0f;font-weight:600}
.egg-test-big{font:400 clamp(40px,9vw,96px)/.86 "Bebas Neue","Arial Narrow",Impact,sans-serif;text-transform:uppercase;color:#f6efe6}
.egg-test-big i{font-style:normal;color:#ff5b0f}
html.egg-grading img,html.egg-grading video,html.egg-grading canvas,html.egg-grading picture{filter:var(--egg-grade) !important;transition:filter .2s ease}
html.egg-grading.egg-slow img,html.egg-grading.egg-slow video,html.egg-grading.egg-slow canvas{transition:filter 1.2s ease}
.egg-grade-name{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:${Z.fx};pointer-events:none;
  font:400 28px/1 "Bebas Neue","Arial Narrow",Impact,sans-serif;letter-spacing:.04em;color:#0b0403;background:#ff5b0f;padding:6px 10px 4px}
html.egg-pop h1,html.egg-pop h2,html.egg-pop h3,html.egg-pop .brand,html.egg-pop a,html.egg-pop button,html.egg-pop p{
  text-shadow:0 0 18px rgba(255,91,15,.95),0 0 3px rgba(255,91,15,.9) !important;transition:text-shadow .5s ease}
html.egg-pop img,html.egg-pop video{box-shadow:0 0 0 1px #ff5b0f,0 0 48px 4px rgba(255,91,15,.55) !important;transition:box-shadow .5s ease}
.egg-pop-glow{box-shadow:inset 0 0 160px 30px rgba(255,91,15,.55);opacity:0;transition:opacity .45s ease}
.egg-pop-glow.egg-in{opacity:1}
.egg-loop{color:rgba(246,239,230,.5);white-space:pre;margin:4px 0 8px;overflow-x:auto}
.egg-loop .egg-on{color:#0b0403;background:#ff5b0f}
.egg-loop .egg-dot{color:#ff5b0f}
`;
const setup = () => css('fx', CSS);

/* ------------------------------------------------------------------ loop --run */
const STAGES = [
    ['brief', 'the goal, from your product: more sales, more eyeballs'],
    ['generate', 'a batch made in Sloosh, the creative harness'],
    ['QC', 'two AI QC layers, then a human check'],
    ['publish', 'live, on every channel the batch was for'],
    ['learn', 'The Warehouse remembers what won']
];

/** Draws the loop into `pre` and prints a line per stage with `log`. Resolves when done. */
export async function loopRun(pre, log, cycles = 2) {
    setup();
    pre.classList.add('egg-loop');
    const names = STAGES.map((s) => s[0]);
    const row = names.map((n) => ` ${n} `);
    const width = row.join(' ─▶ ').length;
    const narrow = (pre.clientWidth || innerWidth) < (width + 6) * 7.4;
    const draw = (active, dot) => {
        const tag = (i, r) => (i === active ? `<span class="egg-on">${r}</span>` : r);
        if (narrow) {
            // a phone: the loop stands upright, the way back runs up the left
            const rows = (names.length - 1) * 2 + 1;
            const at = dot < 0 ? -1 : rows - 1 - Math.round((dot / width) * (rows - 1));
            const bar = (k) => (k === at ? '<span class="egg-dot">●</span>' : '│');
            const out = [];
            names.forEach((n, i) => {
                const k = i * 2;
                const lead = i === 0 ? '┌─▶' : i === names.length - 1 ? '└──' : `${bar(k)}  `;
                out.push(`  ${lead} ${tag(i, row[i])}`);
                if (i < names.length - 1) out.push(`  ${bar(k + 1)}     ↓`);
            });
            pre.innerHTML = out.join('\n');
            return;
        }
        const parts = row.map((r, i) => tag(i, r));
        const track = Array.from({ length: width + 1 }, (_, i) => (i === dot ? '<span class="egg-dot">●</span>' : '─')).join('');
        pre.innerHTML = `  ${parts.join(' ─▶ ')} ─┐\n  ▲${' '.repeat(width + 1)}│\n  └${track}┘`;
    };
    if (reduced()) {
        draw(-1, -1);
        STAGES.forEach(([n, l]) => log(`${n.padEnd(9)} ${l}`));
        log('loop complete. it starts again on its own.');
        return;
    }
    // paced by the clock, not by frames, so a busy page only drops frames, never time
    const LAP = 2400, t0 = performance.now();
    let said = -1;
    for (;;) {
        if (!pre.isConnected) return;
        const t = performance.now() - t0;
        if (t >= LAP * cycles) break;
        const f = (t % LAP) / LAP;
        const i = Math.min(names.length - 1, Math.floor(f * names.length));
        if (t < LAP && i > said) { for (let k = said + 1; k <= i; k++) log(`${names[k].padEnd(9)} ${STAGES[k][1]}`); said = i; }
        draw(i, width - Math.round(f * width)); // the way back runs right to left under the row
        await wait(50);
    }
    draw(-1, -1);
    log(`loop x${cycles} done. it keeps running on its own, and gets better every lap.`);
}

/* ------------------------------------------------------------------ test --n 400 */
export async function testN(n = 400) {
    setup();
    n = Math.max(4, Math.min(900, n | 0 || 400));
    const side = Math.ceil(Math.sqrt(n));
    const label = el('p', 'egg-test-label', { html: `testing <b>${n}</b> variants at once` });
    const grid = el('div', 'egg-test-grid');
    grid.style.gridTemplateColumns = `repeat(${side},1fr)`;
    const tiles = [];
    for (let i = 0; i < n; i++) {
        const t = el('div', 'egg-tile');
        const a = STUDIO[1 + (i * 7) % 4], b = STUDIO[(i * 3) % 5];
        t.style.background = `linear-gradient(${(i * 37) % 360}deg,${a},${b})`;
        t.style.transitionDelay = `${Math.random() * 450}ms`;
        tiles.push(t); grid.appendChild(t);
    }
    const layer = el('div', 'egg-fx egg-test', { 'aria-hidden': 'true' }, label, grid);
    document.body.appendChild(layer);
    await wait(30);
    layer.classList.add('egg-in');
    tiles.forEach((t) => t.classList.add('egg-in'));
    const winner = Math.floor(Math.random() * n);
    let alive = tiles.map((_, i) => i).filter((i) => i !== winner);
    await wait(reduced() ? 200 : 900);
    tiles.forEach((t) => { t.style.transitionDelay = '0ms'; });
    if (!reduced()) {
        while (alive.length > 0) {
            const cut = Math.max(1, Math.ceil(alive.length / 2));
            alive.sort(() => Math.random() - 0.5);
            alive.splice(0, cut).forEach((i) => tiles[i].classList.add('egg-out'));
            label.innerHTML = `testing <b>${n}</b> variants · <b>${alive.length + 1}</b> still in`;
            await wait(alive.length > 20 ? 340 : 480);
        }
    } else alive.forEach((i) => tiles[i].classList.add('egg-out'));
    const w = tiles[winner];
    w.classList.add('egg-win');
    const r = w.getBoundingClientRect();
    if (!reduced()) w.style.transform = `translate(${innerWidth / 2 - (r.left + r.width / 2)}px,${innerHeight / 2 - (r.top + r.height / 2)}px) scale(${Math.min(8, 90 / r.width)})`;
    label.replaceWith(el('div', 'egg-test-label', { html: `<div class="egg-test-big">Winner<i>.</i></div>variant <b>#${winner + 1}</b> of ${n}. It becomes the next brief.` }));
    await wait(2400);
    layer.classList.remove('egg-in');
    await wait(450);
    layer.remove();
    return winner + 1;
}

/* ------------------------------------------------------------------ drop */
const GLYPHS = [
    'M8 3L4 5L2 9L5 10.5L6 9V21H18V9L19 10.5L22 9L20 5L16 3C15 4.5 13.5 5 12 5C10.5 5 9 4.5 8 3Z', // tee
    'M6 3H18L19 21H14L12 9L10 21H5Z', // trousers
    'M9 2H15L14 7L19 21H5L10 7Z', // dress
    'M8 4C8 2 16 2 16 4L20 6L22 13L19 14L18 11V21H6V11L5 14L2 13L4 6Z', // hoodie
    'M3 15C3 8 7 5 12 5C17 5 20 8 20 13L23 15Z', // cap
    'M2 17V11L7 10L10 13L17 14C20 14.5 22 15.5 22 17V19H2Z', // sneaker
    'M12 3C13.1 3 14 3.9 14 5C14 5.8 13.5 6.4 12.8 6.8L12.5 7L22 14V16H2V14L11.5 7' // hanger
];
const INKS = ['#ff5b0f', '#f6efe6', '#eb6312', '#cc330a', '#2c3e9e', '#2457c5', '#e9e1cf'];

export async function drop() {
    const cv = el('canvas', 'egg-fx', { 'aria-hidden': 'true' });
    setup();
    document.body.appendChild(cv);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = `${W}px`; cv.style.height = `${H}px`;
    const g = cv.getContext('2d');
    g.scale(dpr, dpr);
    const paths = GLYPHS.map((d) => new Path2D(d));
    const still = reduced();
    const N = still ? 26 : Math.round(Math.min(160, W * 0.16));
    const bits = Array.from({ length: N }, (_, i) => ({
        x: still ? Math.random() * W : W / 2 + (Math.random() - 0.5) * W * 0.3,
        y: still ? Math.random() * H : -20 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 9, vy: Math.random() * 4 + 2,
        r: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.2,
        s: 0.7 + Math.random() * 0.9, p: paths[i % paths.length], c: INKS[i % INKS.length], w: Math.random() * 6
    }));
    const T = still ? 1800 : 3400;
    const t0 = performance.now();
    await new Promise((done) => {
        const frame = (now) => {
            const t = now - t0;
            g.clearRect(0, 0, W, H);
            const fade = still ? Math.min(1, t / 300, (T - t) / 400) : Math.min(1, (T - t) / 600);
            g.globalAlpha = Math.max(0, fade);
            for (const b of bits) {
                if (!still) {
                    b.vy = Math.min(b.vy + 0.18, 6); b.vx *= 0.985;
                    b.x += b.vx + Math.sin((t / 300) + b.w) * 0.6; b.y += b.vy; b.r += b.vr;
                }
                g.save();
                g.translate(b.x, b.y); g.rotate(b.r); g.scale(b.s, b.s); g.translate(-12, -12);
                g.fillStyle = b.c; g.strokeStyle = b.c; g.lineWidth = 1.6;
                if (b.p === paths[6]) g.stroke(b.p); else g.fill(b.p);
                g.restore();
            }
            if (t < T) requestAnimationFrame(frame); else done();
        };
        requestAnimationFrame(frame);
    });
    cv.remove();
}

/* ------------------------------------------------------------------ refresh */
const GRADES = [
    ['Warm key', 'sepia(.35) saturate(1.5) hue-rotate(-8deg) brightness(1.05)'],
    ['Silver', 'grayscale(1) contrast(1.2) brightness(1.05)'],
    ['Blue hour', 'saturate(.8) hue-rotate(185deg) brightness(.95)'],
    ['High key', 'brightness(1.25) contrast(.9) saturate(.9)'],
    ['Ember', 'sepia(.6) saturate(2.2) hue-rotate(-25deg) contrast(1.1)'],
    ['Film', 'contrast(1.1) saturate(.75) sepia(.15)']
];
export async function refresh(log) {
    setup();
    const h = document.documentElement;
    const slow = reduced();
    const name = el('div', 'egg-grade-name', { 'aria-hidden': 'true' });
    document.body.appendChild(name);
    h.classList.add('egg-grading');
    h.classList.toggle('egg-slow', slow);
    const list = slow ? [GRADES[0]] : GRADES;
    for (const [n, f] of list) {
        h.style.setProperty('--egg-grade', f);
        name.textContent = n;
        log?.(`grade  ${n.toLowerCase()}`);
        await wait(slow ? 1600 : 520);
    }
    h.style.setProperty('--egg-grade', 'none');
    name.remove();
    await wait(slow ? 1300 : 250);
    h.classList.remove('egg-grading', 'egg-slow');
    h.style.removeProperty('--egg-grade');
}

/* ------------------------------------------------------------------ sudo make it pop */
export async function pop() {
    setup();
    const h = document.documentElement;
    const glow = el('div', 'egg-fx egg-pop-glow', { 'aria-hidden': 'true' });
    document.body.appendChild(glow);
    h.classList.add('egg-pop');
    requestAnimationFrame(() => glow.classList.add('egg-in'));
    await wait(1700);
    glow.classList.remove('egg-in');
    h.classList.remove('egg-pop');
    await wait(500);
    glow.remove();
}
