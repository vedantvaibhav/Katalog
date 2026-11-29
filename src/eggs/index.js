// Site-wide Easter eggs for catalog@ktlg. Safe to call on every page: the vanilla home
// (src/model.js) and the React pages (src/shared/mount.jsx). Plain DOM, its own namespaced CSS
// (egg-*), no network calls. Anything heavy loads on first use. Each egg lives in its own module:
//
//   terminal.js  ` or "ktlg" or a long press on the K: catalog@ktlg:~$ (lazy)
//   palette.js   ⌘K / Ctrl+K: jump anywhere, run commands (lazy)
//   night.js     Konami code, or seven taps on the footer's "@": night shoot
//   cursor.js    desktop: an orange ring that grows over links, "SKU" over pictures
//   idle.js      45 s idle: a playful counter in the corner
//   select.js    select text: "catalogued ✓"
//   polaroid.js  the hidden one: `ls -a` in the terminal (lazy)
//   console.js   console art
import { css, typing, stack, toast } from './util.js';
import { consoleArt } from './console.js';
import { startCursor } from './cursor.js';
import { startIdle } from './idle.js';
import { startSelect } from './select.js';
import { toggleNight, isNight } from './night.js';

const terminal = () => import('./terminal.js');
const palette = () => import('./palette.js');
const polaroid = () => import('./polaroid.js');

const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
const LOGO = '[data-egg-logo], #logo, .logo, header a[href="/"]';
const modalOpen = () => Boolean(document.querySelector('.egg-term, .egg-pal'));

async function openTerminal(cmd) { (await palette()).closePalette?.(true); (await terminal()).openTerminal(cmd); }
async function toggleTerminal() {
    const p = await palette();
    if (p.isPaletteOpen()) { p.closePalette(true); return (await terminal()).openTerminal(); }
    (await terminal()).toggleTerminal();
}
async function togglePalette() {
    const t = await terminal();
    if (t.isTerminalOpen()) t.closeTerminal();
    (await palette()).togglePalette();
}

function keys() {
    let buf = '', k = 0;
    addEventListener('keydown', (e) => {
        const key = (e.key || '').toLowerCase();
        // Esc closes the top egg, and only that: the page's own Esc does not also fire
        if (key === 'escape' && stack.length) {
            e.preventDefault(); e.stopImmediatePropagation();
            stack[stack.length - 1]();
            return;
        }
        if (key === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
            e.preventDefault(); e.stopImmediatePropagation();
            togglePalette();
            return;
        }
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (typing(e.target)) { buf = ''; k = 0; return; }
        if (e.key === '`') { e.preventDefault(); toggleTerminal(); return; }
        const inEgg = /** @type {Element} */ (e.target).closest?.('[data-egg-own]');
        if (inEgg || modalOpen()) return;
        // "ktlg", typed anywhere that is not a field
        if (key.length === 1) {
            buf = (buf + key).slice(-4);
            if (buf === 'ktlg') { buf = ''; openTerminal(); }
        }
        // the Konami code
        k = key === KONAMI[k] ? k + 1 : key === KONAMI[0] ? 1 : 0;
        if (k === KONAMI.length) { k = 0; toggleNight(); }
    }, true);
}

function touches() {
    // a long press on the K mark opens the terminal; a scroll, a short tap or a drag never does
    let timer = 0, sx = 0, sy = 0, fired = 0;
    const cancel = () => clearTimeout(timer);
    document.addEventListener('touchstart', (e) => {
        const logo = /** @type {Element} */ (e.target).closest?.(LOGO);
        if (!logo || e.touches.length > 1) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        cancel();
        timer = setTimeout(() => { fired = Date.now(); navigator.vibrate?.(12); openTerminal(); }, 650);
    }, { passive: true, capture: true });
    document.addEventListener('touchmove', (e) => {
        const p = e.touches[0];
        if (p && Math.hypot(p.clientX - sx, p.clientY - sy) > 10) cancel();
    }, { passive: true, capture: true });
    document.addEventListener('touchend', cancel, { passive: true, capture: true });
    document.addEventListener('touchcancel', cancel, { passive: true, capture: true });
    // the press that opened the terminal is not also a tap on the logo's link
    const swallow = (e) => {
        if (Date.now() - fired < 900 && /** @type {Element} */ (e.target).closest?.(LOGO)) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    document.addEventListener('click', swallow, true);
    document.addEventListener('contextmenu', swallow, true);

    // seven taps on the footer's "@" toggle night shoot
    let taps = 0, last = 0, hint = null;
    document.addEventListener('click', (e) => {
        const t = /** @type {HTMLElement} */ (e.target);
        const at = t.closest?.('[data-egg-at]') || (t.closest?.('footer') && t.children.length === 0 && t.textContent.trim() === '@' ? t : null);
        if (!at) return;
        const now = Date.now();
        taps = now - last < 1500 ? taps + 1 : 1;
        last = now;
        if (taps >= 4 && taps < 7) { hint?.close(); hint = toast(`${7 - taps} more…`, 900); }
        if (taps === 7) { taps = 0; hint?.close(); toggleNight(); }
    }, true);
}

function expose() {
    const list = [
        ['terminal', 'Press `, type ktlg anywhere, or long-press the K on a phone', 'ktlg.terminal()'],
        ['palette', '⌘K or Ctrl+K: jump to any page or case study', 'ktlg.palette()'],
        ['night shoot', 'The Konami code, or tap the footer\'s @ seven times', 'ktlg.night()'],
        ['cursor', 'Desktop: watch the ring over links and pictures', ''],
        ['idle', 'Leave the page alone for 45 seconds', ''],
        ['catalogued', 'Select some text', ''],
        ['hidden', 'In the terminal, look for what ls does not show', '…']
    ];
    window.ktlg = Object.freeze({
        help() {
            try { console.table(list.map(([egg, how, call]) => ({ egg, how, call }))); } catch { console.log(list.map((l) => l.join(' — ')).join('\n')); }
            return 'catalog@ktlg — seven eggs. Some are hidden better than others.';
        },
        terminal: (cmd) => { openTerminal(cmd); return 'catalog@ktlg:~$'; },
        palette: () => { togglePalette(); return '⌘K'; },
        night: () => { const on = toggleNight(); return on ? 'Night shoot. Lights are yours.' : 'Lights up.'; },
        get nightShoot() { return isNight(); },
        polaroid: async () => { (await polaroid()).openPolaroids(); return 'developing…'; },
        version: 'catalog@ktlg'
    });
}

function start() {
    // a long press on the logo should not raise the phone's link preview
    css('logo', `${LOGO.split(',').map((s) => `${s.trim()}`).join(',')}{-webkit-touch-callout:none}`);
    consoleArt();
    keys();
    touches();
    startCursor();
    startIdle();
    startSelect();
    expose();
}

export function startEggs() {
    if (window.__eggs) return;
    window.__eggs = true;
    try {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
        else start();
    } catch (err) {
        console.warn('catalog@ktlg eggs:', err); // an egg must never break a page
    }
}
