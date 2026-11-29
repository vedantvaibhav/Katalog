// The hidden one. `ls -a` in the terminal reveals `polaroid`: the work pictures (public/work/)
// drop onto the page as a stack of draggable polaroids, and an image trail follows the pointer.
// Esc or "Put them away" clears it. Loaded on first use only. The page keeps scrolling under it.
import { css, el, reduced, Z, pushLayer, toast } from './util.js';
import { CASES } from '../cases.js';

const FILES = ['shein', 'derby', 'van-heusen', 'crafeed', 'celio', 'sneakers', 'ethnic-wear', 'catalog'];
const CSS = `
.egg-pol{position:fixed;inset:0;z-index:${Z.polaroid};pointer-events:none;overflow:hidden}
.egg-pol *{box-sizing:border-box}
.egg-trail{position:absolute;left:0;top:0;width:clamp(90px,11vw,150px);aspect-ratio:4/5;object-fit:cover;pointer-events:none;opacity:0;will-change:transform,opacity;
  box-shadow:0 10px 30px -10px rgba(0,0,0,.6)}
.egg-card{position:absolute;left:0;top:0;width:clamp(140px,40vw,230px);padding:9px 9px 0;background:#f6efe6;color:#141414;
  box-shadow:0 1px 0 rgba(0,0,0,.08),0 24px 50px -18px rgba(0,0,0,.7);pointer-events:auto;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;
  transition:transform .9s cubic-bezier(.2,.9,.25,1.05),box-shadow .25s}
.egg-card.egg-drag{cursor:grabbing;transition:box-shadow .25s;box-shadow:0 1px 0 rgba(0,0,0,.08),0 40px 70px -20px rgba(0,0,0,.75)}
.egg-card img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;pointer-events:none;-webkit-user-drag:none;background:#1f0504}
.egg-card figcaption{font:italic 400 clamp(16px,2.6vw,20px)/1 "Instrument Serif",Georgia,serif;padding:10px 2px 14px;display:flex;justify-content:space-between;align-items:baseline}
.egg-card figcaption span{font:600 9px/1 Geist,sans-serif;font-style:normal;letter-spacing:.1em;color:#ff5b0f}
.egg-pol-x{position:absolute;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);pointer-events:auto;
  font:400 22px/1 "Bebas Neue","Arial Narrow",Impact,sans-serif;letter-spacing:.04em;color:#0b0403;background:#ff5b0f;border:0;padding:10px 16px 8px;cursor:pointer}
.egg-pol-x:hover{background:#f6efe6}
.egg-pol-x:focus-visible{outline:2px solid #f6efe6;outline-offset:2px}
@media (prefers-reduced-motion: reduce){.egg-card{transition:opacity .2s linear}}
`;

let open = null;
export function openPolaroids() {
    if (open) return;
    css('pol', CSS);
    const still = reduced();
    const layer = el('div', 'egg-pol', { 'aria-label': 'Polaroids of the work', role: 'region' });
    const trailBox = el('div', '', { 'aria-hidden': 'true' });
    layer.appendChild(trailBox);
    const name = (f) => CASES.find((c) => c.image === `work/${f}.jpg`)?.name || 'catalog@ktlg';
    const src = (f) => `/work/${f}.jpg`;

    // the stack
    let z = 10;
    const W = innerWidth, H = innerHeight;
    const cards = FILES.map((f, i) => {
        const img = el('img', '', { src: src(f), alt: name(f), draggable: 'false', decoding: 'async' });
        const card = el('figure', 'egg-card', null, img, el('figcaption', '', { html: `${name(f)}<span>SKU ${String(i + 1).padStart(3, '0')}</span>` }));
        card.style.margin = '0';
        const cw = Math.min(230, Math.max(140, W * 0.4));
        const s = { x: W / 2 - cw / 2 + (Math.random() - 0.5) * Math.min(W * 0.5, 520), y: H / 2 - cw * 0.75 + (Math.random() - 0.5) * Math.min(H * 0.35, 260), r: (Math.random() - 0.5) * 22 };
        const put = () => { card.style.transform = `translate3d(${s.x}px,${s.y}px,0) rotate(${s.r}deg)`; };
        card.style.zIndex = String(++z);
        if (still) put();
        else {
            card.style.transform = `translate3d(${s.x + (Math.random() - 0.5) * 300}px,${-H * 0.9}px,0) rotate(${s.r * 3}deg)`;
            setTimeout(put, 60 + i * 110);
        }
        drag(card, s, put);
        layer.appendChild(card);
        return card;
    });

    function drag(card, s, put) {
        let px = 0, py = 0, id = null;
        card.addEventListener('pointerdown', (e) => {
            id = e.pointerId; px = e.clientX; py = e.clientY;
            card.setPointerCapture(id);
            card.classList.add('egg-drag');
            card.style.zIndex = String(++z);
            e.preventDefault();
        });
        card.addEventListener('pointermove', (e) => {
            if (e.pointerId !== id) return;
            const dx = e.clientX - px, dy = e.clientY - py;
            px = e.clientX; py = e.clientY;
            s.x += dx; s.y += dy;
            if (!still) s.r = Math.max(-18, Math.min(18, s.r * 0.92 + dx * 0.35));
            put();
            if (e.pointerType !== 'mouse') trail(e.clientX, e.clientY);
        });
        const up = (e) => { if (e.pointerId !== id) return; id = null; card.classList.remove('egg-drag'); };
        card.addEventListener('pointerup', up);
        card.addEventListener('pointercancel', up);
    }

    // the trail: a pool of pictures, one laid down every so many pixels the pointer travels
    const POOL = 14, pool = [];
    for (let i = 0; i < POOL; i++) { const im = el('img', 'egg-trail', { src: src(FILES[i % FILES.length]), alt: '' }); trailBox.appendChild(im); pool.push(im); }
    let next = 0, lx = -1e4, ly = -1e4;
    function trail(x, y) {
        if (still) return;
        if (Math.hypot(x - lx, y - ly) < 90) return;
        const dx = x - lx, dy = y - ly;
        lx = x; ly = y;
        const im = pool[next++ % POOL];
        im.style.zIndex = String(next);
        const w = im.offsetWidth || 120, h = w * 1.25;
        const from = `translate3d(${x - w / 2 - dx * 0.3}px,${y - h / 2 - dy * 0.3}px,0) scale(.7)`;
        const mid = `translate3d(${x - w / 2}px,${y - h / 2}px,0) scale(1)`;
        const end = `translate3d(${x - w / 2 + dx * 0.2}px,${y - h / 2 + 40}px,0) scale(.5)`;
        im.getAnimations().forEach((a) => a.cancel());
        im.animate([{ transform: from, opacity: 0 }, { transform: mid, opacity: 1, offset: 0.2 }, { transform: mid, opacity: 1, offset: 0.5 }, { transform: end, opacity: 0 }],
            { duration: 1100, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'forwards' });
    }
    const move = (e) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') trail(e.clientX, e.clientY); };
    addEventListener('pointermove', move, { passive: true });

    const x = el('button', 'egg-pol-x', { type: 'button', text: 'Put them away' });
    x.addEventListener('click', () => closePolaroids());
    layer.appendChild(x);
    document.body.appendChild(layer);
    const unlayer = pushLayer(() => closePolaroids());
    toast('Developed. Drag them around.', 2400);

    open = () => {
        unlayer();
        removeEventListener('pointermove', move);
        if (still) { layer.remove(); return; }
        cards.forEach((c, i) => {
            c.style.transition = `transform .7s cubic-bezier(.6,0,.8,.4) ${i * 40}ms, opacity .7s ${i * 40}ms`;
            c.style.transform += ` translate3d(0,${H * 1.2}px,0)`;
            c.style.opacity = '0';
        });
        x.remove();
        setTimeout(() => layer.remove(), 800 + cards.length * 40);
    };
}

export function closePolaroids() {
    if (!open) return;
    const c = open; open = null; c();
}
