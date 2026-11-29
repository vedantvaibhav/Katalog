// Small helpers every egg shares: injected CSS, a toast, the reduced-motion check, "is the
// visitor typing", and going to a page. Plain DOM, no framework, no network.

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Inject a stylesheet once, by id. Every class it uses starts with egg-. */
export function css(id, text) {
    if (document.getElementById(`egg-css-${id}`)) return;
    const s = document.createElement('style');
    s.id = `egg-css-${id}`;
    s.textContent = text;
    document.head.appendChild(s);
}

/** Make an element: el('div', 'egg-a egg-b', {role: 'dialog'}, ...children) */
export function el(tag, cls, attrs, ...kids) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
        if (k === 'text') n.textContent = v;
        else if (k === 'html') n.innerHTML = v;
        else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v);
    }
    for (const k of kids) if (k) n.append(k);
    return n;
}

/** The visitor is typing somewhere: never steal their keys. */
export function typing(target) {
    const t = /** @type {HTMLElement} */ (target);
    if (!t || !t.closest) return false;
    if (t.closest('[data-egg-own]')) return false; // our own inputs handle themselves
    return Boolean(t.isContentEditable || t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
}

/** Go to a page. On the home, a '/#/work' address only changes the hash, which the home follows. */
export function go(href) {
    const url = new URL(href, location.href);
    if (url.pathname === location.pathname && url.hash) location.hash = url.hash;
    else location.href = url.href;
}

/** Layers, top to bottom. One place so the eggs never fight over who is on top. */
export const Z = { cursor: 2147483600, toast: 2147483500, fx: 2147483400, term: 2147483300, palette: 2147483300, polaroid: 2147483200, night: 2147483100 };

const BASE = `
.egg-toast-wrap{position:fixed;right:16px;bottom:16px;z-index:${Z.toast};display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;max-width:calc(100vw - 32px)}
.egg-toast{pointer-events:auto;font:14px/1.4 Geist,"Helvetica Neue",Arial,sans-serif;color:#f6efe6;background:rgba(20,8,6,.78);
  -webkit-backdrop-filter:blur(14px) saturate(1.2);backdrop-filter:blur(14px) saturate(1.2);border:1px solid rgba(246,239,230,.14);
  box-shadow:0 0 0 1px rgba(255,91,15,.08),0 18px 50px -20px rgba(235,99,18,.55);padding:12px 14px;max-width:340px;
  opacity:0;transform:translateY(8px);transition:opacity .5s cubic-bezier(.2,.7,.1,1),transform .5s cubic-bezier(.2,.7,.1,1)}
.egg-toast.egg-in{opacity:1;transform:none}
.egg-toast b{font-weight:600;color:#ff5b0f}
.egg-toast small{display:block;margin-top:4px;color:rgba(246,239,230,.55);font-size:12px}
@media (max-width:640px){.egg-toast-wrap{top:calc(12px + env(safe-area-inset-top));bottom:auto;right:12px;left:12px;align-items:stretch;max-width:none}.egg-toast{max-width:none}}
@media (prefers-reduced-motion: reduce){.egg-toast{transition:opacity .2s linear;transform:none}}
`;

let wrap;
/** A quiet toast in the corner. Returns { el, close }. */
export function toast(html, ms = 3200) {
    css('base', BASE);
    if (!wrap || !wrap.isConnected) {
        wrap = el('div', 'egg-toast-wrap', { 'aria-live': 'polite', role: 'status' });
        document.body.appendChild(wrap);
    }
    const t = el('div', 'egg-toast', { html });
    wrap.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('egg-in')));
    let timer;
    const close = () => {
        clearTimeout(timer);
        t.classList.remove('egg-in');
        setTimeout(() => t.remove(), 520);
    };
    if (ms) timer = setTimeout(close, ms);
    return { el: t, close };
}

/** One registry of open overlays so Esc closes the top one, and only one. */
export const stack = [];
export function pushLayer(close) { stack.push(close); return () => { const i = stack.indexOf(close); if (i >= 0) stack.splice(i, 1); }; }

/** Lock the page's scroll while a full-screen egg is open; gives back what was there. */
export function lockScroll() {
    const h = document.documentElement, b = document.body;
    const prev = [h.style.overflow, b.style.overflow];
    h.style.overflow = 'hidden'; b.style.overflow = 'hidden';
    return () => { h.style.overflow = prev[0]; b.style.overflow = prev[1]; };
}

const sess = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch { return null; } };
export const secret = { get: () => sess('egg-ls-a') === '1', set: () => sess('egg-ls-a', '1') };
