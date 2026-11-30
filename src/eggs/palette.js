// ⌘K / Ctrl+K: a command palette. Jump to any page or case study, run a terminal command,
// toggle night shoot. Arrow keys move, Enter runs, Esc closes. Loaded on first use only.
import { css, el, go, reduced, Z, pushLayer, lockScroll, secret } from './util.js';
import { PAGES, WORK } from './routes.js';
import { toggleNight, isNight } from './night.js';

const CSS = `
.egg-pal{position:fixed;inset:0;z-index:${Z.palette};display:flex;align-items:flex-start;justify-content:center;padding:min(16vh,140px) 16px 16px;
  background:rgba(5,2,1,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .25s ease;
  font:15px/1.4 Geist,"Helvetica Neue",Arial,sans-serif;color:#f6efe6}
.egg-pal.egg-in{opacity:1}
.egg-pal *{box-sizing:border-box}
.egg-pal-box{position:relative;width:min(640px,100%);max-height:min(560px,calc(100vh - 32px));display:flex;flex-direction:column;
  background:rgba(20,8,6,.86);-webkit-backdrop-filter:blur(20px) saturate(1.3);backdrop-filter:blur(20px) saturate(1.3);
  border:1px solid rgba(246,239,230,.14);box-shadow:0 30px 90px -30px rgba(235,99,18,.6),0 0 0 1px rgba(255,91,15,.06);
  transform:translateY(-8px) scale(.985);transition:transform .35s cubic-bezier(.2,.7,.1,1);overflow:hidden}
.egg-pal.egg-in .egg-pal-box{transform:none}
.egg-pal-box::before{content:"";position:absolute;left:0;right:0;top:0;height:1px;background:linear-gradient(90deg,transparent,#ff5b0f,transparent);opacity:.8}
.egg-pal-in{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(246,239,230,.12)}
.egg-pal-in svg{flex:none;width:18px;height:18px;color:#ff5b0f}
.egg-pal-q{flex:1;min-width:0;font:inherit;font-size:16px;color:#f6efe6;background:transparent;border:0;outline:none}
.egg-pal-q::placeholder{color:rgba(246,239,230,.4)}
.egg-pal-kbd{font:11px/1 Geist,sans-serif;color:rgba(246,239,230,.5);border:1px solid rgba(246,239,230,.18);padding:4px 6px}
.egg-pal-list{overflow-y:auto;overscroll-behavior:contain;padding:6px}
.egg-pal-g{font:400 15px/1 "Bebas Neue","Arial Narrow",Impact,sans-serif;letter-spacing:.06em;color:rgba(246,239,230,.45);padding:12px 10px 6px}
.egg-pal-i{display:flex;width:100%;align-items:baseline;justify-content:space-between;gap:16px;text-align:left;font:inherit;color:inherit;background:transparent;border:0;padding:10px;cursor:pointer}
.egg-pal-i span:last-child{color:rgba(246,239,230,.45);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.egg-pal-i[aria-selected="true"]{background:rgba(255,91,15,.14);box-shadow:inset 2px 0 0 #ff5b0f}
.egg-pal-i[aria-selected="true"] span:first-child{color:#ff5b0f}
.egg-pal-i mark{background:none;color:#ff5b0f;text-decoration:underline;text-underline-offset:3px}
.egg-pal-none{padding:20px 10px;color:rgba(246,239,230,.5)}
.egg-pal-foot{display:flex;gap:14px;padding:10px 16px;border-top:1px solid rgba(246,239,230,.12);font-size:12px;color:rgba(246,239,230,.45)}
@media (max-width:640px){.egg-pal{padding-top:16px}.egg-pal-foot{display:none}}
@media (prefers-reduced-motion: reduce){.egg-pal,.egg-pal-box{transition:opacity .15s linear;transform:none}}
`;

const term = (cmd) => async () => (await import('./terminal.js')).openTerminal(cmd);

function items() {
    return [
        ...PAGES.map((p) => ({ group: 'Pages', label: p.label, hint: p.hint, run: () => go(p.href), keys: p.href })),
        ...WORK.map((w) => ({ group: 'Case studies', label: w.label, hint: w.hint, run: () => go(w.href), keys: `work ${w.slug}` })),
        { group: 'Terminal', label: 'Open the terminal', hint: '`  or type ktlg', run: term() },
        { group: 'Terminal', label: 'loop --run', hint: 'brief → generate → QC → publish → learn', run: term('loop --run') },
        { group: 'Terminal', label: 'test --n 400', hint: 'four hundred variants, one winner', run: term('test --n 400') },
        { group: 'Terminal', label: 'drop', hint: 'a new drop', run: term('drop') },
        { group: 'Terminal', label: 'refresh', hint: 'the pictures, through a few grades', run: term('refresh') },
        { group: 'Terminal', label: 'sudo make it pop', hint: 'everything, briefly, orange', run: term('sudo make it pop') },
        ...(secret.get() ? [{ group: 'Terminal', label: 'polaroid', hint: 'you found it', run: async () => (await import('./polaroid.js')).openPolaroids() }] : []),
        { group: 'Modes', label: isNight() ? 'Night shoot: off' : 'Night shoot: on', hint: 'a spotlight that follows you', run: toggleNight, keys: 'night dark spotlight lights' }
    ];
}

/** Subsequence match with a score: earlier and tighter hits rank higher. */
function score(q, s) {
    if (!q) return { s: 0, at: [] };
    const hay = s.toLowerCase(); let i = 0, last = -1, sc = 0; const at = [];
    for (const ch of q) {
        const j = hay.indexOf(ch, i);
        if (j < 0) return null;
        sc += j === last + 1 ? 3 : 1; sc -= j * 0.01;
        at.push(j); last = j; i = j + 1;
    }
    if (hay.startsWith(q)) sc += 5;
    return { s: sc, at };
}
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const marked = (s, at) => [...s].map((c, i) => (at.includes(i) ? `<mark>${esc(c)}</mark>` : esc(c))).join('');

let p = null;
export function isPaletteOpen() { return Boolean(p); }
export function togglePalette() { return p ? closePalette() : openPalette(); }

export function openPalette() {
    if (p) return;
    css('pal', CSS);
    const before = document.activeElement;
    const q = el('input', 'egg-pal-q', {
        'data-egg-own': '', type: 'text', placeholder: 'Jump to a page, a case study, a command…', 'aria-label': 'Search commands',
        role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'egg-pal-list', autocomplete: 'off', spellcheck: 'false'
    });
    const list = el('div', 'egg-pal-list', { id: 'egg-pal-list', role: 'listbox', 'data-lenis-prevent': '' });
    const box = el('div', 'egg-pal-box', null,
        el('div', 'egg-pal-in', null, el('span', '', { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' }), q, el('span', 'egg-pal-kbd', { text: 'esc' })),
        list,
        el('div', 'egg-pal-foot', { html: '<span>↑ ↓ move</span><span>↵ open</span><span>` terminal</span>' }));
    const root = el('div', 'egg-pal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Command palette' }, box);
    root.addEventListener('pointerdown', (e) => { if (e.target === root) closePalette(); });
    document.body.appendChild(root);
    requestAnimationFrame(() => root.classList.add('egg-in'));
    const unlock = lockScroll();

    const all = items();
    let shown = [], sel = 0;
    const draw = () => {
        const v = q.value.trim().toLowerCase();
        shown = all.map((it) => {
            const a = score(v, it.label), b = it.keys ? score(v, it.keys) : null, c = score(v, it.group);
            const best = a || (b && { s: b.s - 1, at: [] }) || (c && { s: c.s - 2, at: [] });
            return best && { it, s: best.s, at: a ? a.at : [] };
        }).filter(Boolean);
        if (v) shown.sort((x, y) => y.s - x.s);
        sel = Math.min(sel, Math.max(0, shown.length - 1));
        list.replaceChildren();
        if (!shown.length) { list.appendChild(el('div', 'egg-pal-none', { text: 'Nothing catalogued under that. Try “work” or “loop”.' })); return; }
        let group = '';
        shown.forEach((r, i) => {
            if (!v && r.it.group !== group) { group = r.it.group; list.appendChild(el('div', 'egg-pal-g', { text: group, role: 'presentation' })); }
            const b = el('button', 'egg-pal-i', { type: 'button', role: 'option', id: `egg-pal-${i}`, 'aria-selected': String(i === sel), html: `<span>${marked(r.it.label, r.at)}</span><span>${esc(r.it.hint || '')}</span>` });
            b.addEventListener('click', () => pick(i));
            b.addEventListener('pointermove', () => { if (sel !== i) { sel = i; mark(); } });
            list.appendChild(b);
        });
        q.setAttribute('aria-activedescendant', `egg-pal-${sel}`);
    };
    const mark = () => {
        list.querySelectorAll('.egg-pal-i').forEach((b, i) => b.setAttribute('aria-selected', String(i === sel)));
        q.setAttribute('aria-activedescendant', `egg-pal-${sel}`);
        list.querySelector(`#egg-pal-${sel}`)?.scrollIntoView({ block: 'nearest' });
    };
    const pick = (i) => { const r = shown[i]; if (!r) return; closePalette(true); r.it.run(); };
    q.addEventListener('input', () => { sel = 0; draw(); });
    q.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); mark(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); mark(); }
        else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
        else if (e.key === 'Tab') { e.preventDefault(); }
    });
    draw();
    q.focus({ preventScroll: true });

    const unlayer = pushLayer(() => closePalette());
    p = {
        close: (keepFocus) => {
            unlayer(); unlock();
            root.classList.remove('egg-in');
            setTimeout(() => root.remove(), reduced() ? 150 : 260);
            if (!keepFocus && before && before.focus && before !== document.body) before.focus({ preventScroll: true });
        }
    };
}

export function closePalette(keepFocus) {
    if (!p) return;
    const c = p.close; p = null; c(keepFocus);
}
