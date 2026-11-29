// Selecting text shows a tiny "catalogued ✓" above it for a second. Desktop pointers only, so it
// never sits on top of a phone's own copy menu. It takes no pointer and does not touch the selection.
import { css, el, finePointer, Z } from './util.js';

const CSS = `
.egg-tip{position:fixed;z-index:${Z.toast};pointer-events:none;transform:translate(-50%,-100%) translateY(-8px);
  font:600 11px/1 Geist,"Helvetica Neue",Arial,sans-serif;letter-spacing:.04em;color:#0b0403;background:#ff5b0f;padding:5px 7px;
  opacity:0;transition:opacity .25s,transform .35s cubic-bezier(.2,.7,.1,1)}
.egg-tip.egg-in{opacity:1;transform:translate(-50%,-100%) translateY(-12px)}
@media (prefers-reduced-motion: reduce){.egg-tip,.egg-tip.egg-in{transform:translate(-50%,-100%) translateY(-10px)}}
`;

export function startSelect() {
    if (!finePointer()) return;
    let tip = null, hide = 0, last = '';
    document.addEventListener('mouseup', (e) => {
        if (/** @type {Element} */ (e.target).closest?.('input, textarea, [data-egg-own]')) return;
        setTimeout(() => {
            const sel = getSelection();
            const text = sel && !sel.isCollapsed ? sel.toString().trim() : '';
            if (text.length < 2 || text === last) return;
            last = text;
            const r = sel.getRangeAt(0).getBoundingClientRect();
            if (!r.width && !r.height) return;
            css('select', CSS);
            if (!tip) { tip = el('div', 'egg-tip', { 'aria-hidden': 'true', text: 'catalogued ✓' }); document.body.appendChild(tip); }
            tip.style.left = `${Math.min(innerWidth - 50, Math.max(50, r.left + r.width / 2))}px`;
            tip.style.top = `${Math.max(28, r.top)}px`;
            tip.classList.remove('egg-in');
            requestAnimationFrame(() => tip.classList.add('egg-in'));
            clearTimeout(hide);
            hide = setTimeout(() => tip.classList.remove('egg-in'), 1100);
        }, 0);
    });
    document.addEventListener('selectionchange', () => { if (getSelection()?.isCollapsed) last = ''; });
}
