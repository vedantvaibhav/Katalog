// Small helpers every egg shares: injected CSS, the reduced-motion check, "is the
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


/** Toasts are off: the owner asked for none anywhere (1 Dec 2026). Eggs still call this, so it
 * stays, and hands back something that can be closed. */
export function toast() {
    return { el: null, close() {} };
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
