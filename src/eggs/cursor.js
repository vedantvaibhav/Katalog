// Desktop only: a small green ring (orange until 17 Dec 2026) that trails the pointer, grows over links and buttons and
// shows a tiny "SKU" label over pictures. The system cursor stays, so nothing loses its pointer.
// Off on touch screens, in reduced motion, and over text fields.
import { css, el, finePointer, reduced, Z } from './util.js';

const CSS = `
.egg-cursor{position:fixed;left:0;top:0;z-index:${Z.cursor};pointer-events:none;width:26px;height:26px;margin:-13px 0 0 -13px;
  border:1.5px solid #95bf47;border-radius:50%;opacity:0;transition:width .28s cubic-bezier(.2,.7,.1,1),height .28s cubic-bezier(.2,.7,.1,1),margin .28s cubic-bezier(.2,.7,.1,1),opacity .25s,background-color .25s;will-change:transform}
.egg-cursor.egg-on{opacity:.9}
.egg-cursor.egg-link{width:52px;height:52px;margin:-26px 0 0 -26px;background:rgba(149,191,71,.10)}
.egg-cursor.egg-img{width:40px;height:40px;margin:-20px 0 0 -20px}
.egg-cursor.egg-down{width:18px;height:18px;margin:-9px 0 0 -9px}
.egg-cursor-sku{position:absolute;left:50%;top:100%;transform:translate(-50%,6px);font:600 10px/1 Geist,"Helvetica Neue",Arial,sans-serif;letter-spacing:.08em;
  color:#0b0403;background:#c0de85;padding:3px 5px;white-space:nowrap;opacity:0;transition:opacity .2s}
.egg-cursor.egg-img .egg-cursor-sku{opacity:1}
`;

export function startCursor() {
    if (!finePointer() || reduced()) return;
    css('cursor', CSS);
    const sku = el('span', 'egg-cursor-sku', { text: 'SKU' });
    const ring = el('div', 'egg-cursor', { 'aria-hidden': 'true' }, sku);
    document.body.appendChild(ring);

    let tx = -100, ty = -100, x = -100, y = -100, raf = 0;
    const tick = () => {
        x += (tx - x) * 0.28; y += (ty - y) * 0.28;
        ring.style.transform = `translate3d(${x}px,${y}px,0)`;
        raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const imgs = new WeakMap(); let n = 0;
    addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') { ring.classList.remove('egg-on'); return; }
        tx = e.clientX; ty = e.clientY;
        if (!raf) raf = requestAnimationFrame(tick);
        const t = /** @type {Element} */ (e.target);
        const field = t.closest?.('input, textarea, select, [contenteditable="true"]');
        const link = !field && t.closest?.('a, button, [role="button"], summary, label, [data-egg-link]');
        const img = !field && !link && t.closest?.('img, picture, video');
        ring.classList.toggle('egg-on', !field);
        ring.classList.toggle('egg-link', Boolean(link));
        ring.classList.toggle('egg-img', Boolean(img));
        if (img) {
            if (!imgs.has(img)) imgs.set(img, ++n);
            sku.textContent = `SKU ${String(imgs.get(img)).padStart(3, '0')}`;
        }
    }, { passive: true });
    addEventListener('pointerdown', () => ring.classList.add('egg-down'), { passive: true });
    addEventListener('pointerup', () => ring.classList.remove('egg-down'), { passive: true });
    document.documentElement.addEventListener('mouseleave', () => ring.classList.remove('egg-on'));
    addEventListener('blur', () => ring.classList.remove('egg-on'));
}
