// The terminal: a full-screen glassy shell, catalog@ktlg:~$, with a blinking block cursor.
// Opens on the backtick key, on typing "ktlg" anywhere outside a field, or a long press on the K.
// Tab completes, ↑ ↓ walk the history, Esc or `exit` leaves. On a phone a row of command chips
// sits above the keyboard. Loaded on first use only.
import { css, el, go, reduced, finePointer, Z, pushLayer, lockScroll, secret } from './util.js';
import { toggleNight } from './night.js';

const CSS = `
.egg-term{position:fixed;left:0;top:0;width:100%;height:100%;z-index:${Z.term};display:flex;flex-direction:column;
  font:14px/1.55 ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;color:#f6efe6;
  background:linear-gradient(180deg,rgba(11,4,3,.80) 0%,rgba(20,8,6,.74) 55%,rgba(143,15,8,.42) 100%);
  -webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);
  opacity:0;transform:scale(1.015);transition:opacity .35s cubic-bezier(.2,.7,.1,1),transform .45s cubic-bezier(.2,.7,.1,1)}
.egg-term.egg-in{opacity:1;transform:none}
.egg-term.egg-peek{opacity:0;transition:opacity .5s ease}
.egg-term::before{content:"";position:absolute;inset:auto 0 0 0;height:45%;pointer-events:none;
  background:radial-gradient(80% 100% at 50% 100%,rgba(235,99,18,.30),transparent 70%)}
.egg-term *{box-sizing:border-box}
.egg-term-bar{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid rgba(246,239,230,.12)}
.egg-term-title{font:400 22px/1 "Bebas Neue","Arial Narrow",Impact,sans-serif;letter-spacing:.02em;color:#f6efe6}
.egg-term-title i{font-style:normal;color:#ff5b0f}
.egg-term-x{font:400 20px/1 "Bebas Neue","Arial Narrow",Impact,sans-serif;letter-spacing:.04em;color:#0b0403;background:#ff5b0f;border:0;padding:7px 12px 5px;cursor:pointer}
.egg-term-x:hover{background:#f6efe6}
.egg-term-x:focus-visible,.egg-chip:focus-visible{outline:2px solid #f6efe6;outline-offset:2px}
.egg-term-body{position:relative;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px;-webkit-overflow-scrolling:touch}
.egg-term-out > div{white-space:pre-wrap;word-break:break-word}
.egg-term-out .egg-dim{color:rgba(246,239,230,.5)}
.egg-term-out .egg-or{color:#ff5b0f}
.egg-term-out .egg-err{color:#ff8a5c}
.egg-term-out .egg-cmd{margin-top:6px}
.egg-term-out .egg-grid{display:grid;grid-template-columns:max-content 1fr;column-gap:20px}
.egg-p{color:#f6efe6}.egg-p b{font-weight:400;color:#ff5b0f}
.egg-term-line{position:relative;display:flex;flex-wrap:wrap;margin-top:6px;cursor:text}
.egg-term-mirror{white-space:pre-wrap;word-break:break-all}
.egg-term-cur{background:#ff5b0f;color:#0b0403;animation:egg-blink 1.05s steps(1) infinite}
.egg-term:not(.egg-focus) .egg-term-cur{background:transparent;color:inherit;box-shadow:inset 0 0 0 1px #ff5b0f;animation:none}
@keyframes egg-blink{50%{background:transparent;color:inherit}}
.egg-term-input{position:absolute;inset:0;width:100%;opacity:0;font:inherit;border:0;padding:0;background:transparent;color:transparent;caret-color:transparent;outline:none}
.egg-term-busy .egg-term-line{opacity:.55}
.egg-chips{position:relative;display:flex;gap:8px;overflow-x:auto;padding:10px 16px calc(10px + env(safe-area-inset-bottom));border-top:1px solid rgba(246,239,230,.12);
  touch-action:pan-x;scrollbar-width:none;background:rgba(11,4,3,.35)}
.egg-chips::-webkit-scrollbar{display:none}
.egg-chip{flex:none;font:13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:#f6efe6;background:rgba(246,239,230,.06);border:1px solid rgba(246,239,230,.18);padding:10px 12px;cursor:pointer}
.egg-chip:active{background:#ff5b0f;color:#0b0403;border-color:#ff5b0f}
.egg-chip.egg-hot{border-color:#ff5b0f;color:#ff5b0f}
@media (max-width:640px){.egg-term{font-size:13px}.egg-term-body{padding:12px 16px}}
@media (hover:hover) and (pointer:fine) and (min-width:641px){.egg-chips{display:none}}
@media (prefers-reduced-motion: reduce){.egg-term{transform:none;transition:opacity .2s linear}.egg-term-cur{animation:none}}
`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PROMPT = '<span class="egg-p">catalog@ktlg<b>:~$</b></span> ';
const fx = () => import('./fx.js');

// The commands people see in `help`, in order. polaroid stays hidden until `ls -a`.
const HELP = [
    ['help', 'this list'],
    ['whoami', 'who is on either side of this screen'],
    ['ls skus', 'a few SKUs from the studio floor'],
    ['loop --run', 'brief → generate → QC → publish → learn'],
    ['test --n 400', 'four hundred variants, one winner'],
    ['drop', 'a new drop'],
    ['refresh', 'the page\'s pictures, through a few grades'],
    ['sudo make it pop', 'you know you want to'],
    ['night', 'night shoot: dim the lights'],
    ['work', 'the case studies'],
    ['audit', 'audit your catalog'],
    ['journal', 'notes from the studio'],
    ['contact', 'start a loop of your own'],
    ['clear', 'clear the screen'],
    ['exit', 'leave (or Esc)']
];
const EXTRA = ['ls', 'ls -a', 'ls work', 'loop', 'test', 'studio', 'palette', 'echo', 'cd', 'pwd', 'date'];

let t = null; // the open terminal, if any

export function isTerminalOpen() { return Boolean(t); }
export function toggleTerminal() { return t ? closeTerminal() : openTerminal(); }

export function openTerminal(first) {
    if (t) { t.focus(); if (first) t.exec(first); return; }
    css('term', CSS);
    const before = document.activeElement;
    const out = el('div', 'egg-term-out', { 'aria-live': 'polite' });
    const mirror = el('span', 'egg-term-mirror');
    const input = el('input', 'egg-term-input', {
        'data-egg-own': '', 'aria-label': 'Terminal command', autocomplete: 'off', autocapitalize: 'off',
        autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', type: 'text'
    });
    const line = el('div', 'egg-term-line', null, el('span', '', { html: PROMPT }), mirror, input);
    const body = el('div', 'egg-term-body', { 'data-lenis-prevent': '' }, out, line);
    const x = el('button', 'egg-term-x', { type: 'button', text: 'Exit', 'aria-label': 'Close the terminal' });
    const bar = el('div', 'egg-term-bar', null, el('span', 'egg-term-title', { html: 'catalog@ktlg<i>:</i>~' }), x);
    const chips = el('div', 'egg-chips', { role: 'toolbar', 'aria-label': 'Commands' });
    const root = el('div', 'egg-term', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'catalog@ktlg terminal', 'data-lenis-prevent': '' }, bar, body, chips);
    document.body.appendChild(root);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('egg-in')));
    const unlock = lockScroll();

    // keep the shell above a phone's keyboard
    const vv = window.visualViewport;
    const fit = () => { if (!vv) return; root.style.height = `${vv.height}px`; root.style.top = `${vv.offsetTop}px`; body.scrollTop = body.scrollHeight; };
    vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); fit();

    const hist = []; let hi = 0, busy = false;
    const scroll = () => { body.scrollTop = body.scrollHeight; };
    const print = (html, cls = '') => { const d = el('div', cls, { html }); out.appendChild(d); scroll(); return d; };
    const say = (text, cls) => print(esc(text), cls);

    const paint = () => {
        const v = input.value, at = input.selectionStart ?? v.length;
        mirror.innerHTML = `${esc(v.slice(0, at))}<span class="egg-term-cur">${v[at] ? esc(v[at]) : '&nbsp;'}</span>${esc(v.slice(at + 1))}`;
    };
    for (const e of ['input', 'keyup', 'click', 'select', 'focus']) input.addEventListener(e, () => requestAnimationFrame(paint));
    input.addEventListener('focus', () => root.classList.add('egg-focus'));
    input.addEventListener('blur', () => root.classList.remove('egg-focus'));
    paint();

    const all = () => [...HELP.map((h) => h[0]), ...EXTRA, ...(secret.get() ? ['polaroid'] : [])];

    const chipList = () => ['help', 'whoami', 'ls skus', 'loop --run', 'test --n 400', 'drop', 'refresh', 'sudo make it pop', 'night', 'ls -a', ...(secret.get() ? ['polaroid'] : []), 'clear', 'exit'];
    const drawChips = () => {
        chips.replaceChildren(...chipList().map((c) => el('button', `egg-chip${c === 'polaroid' ? ' egg-hot' : ''}`, { type: 'button', text: c, onclick: () => exec(c) })));
    };
    drawChips();

    const peek = async (fn, level = 'egg-peek') => { root.classList.add(level); try { await fn(); } finally { root.classList.remove(level); } };
    const leave = (href, label) => { say(`opening ${label}…`, 'egg-dim'); setTimeout(() => { closeTerminal(); go(href); }, 380); };

    async function run(raw) {
        const cmd = raw.trim().replace(/\s+/g, ' ');
        const [head, ...rest] = cmd.split(' ');
        const arg = rest.join(' ');
        switch (head.toLowerCase()) {
        case '': return;
        case 'help':
            print(`<div class="egg-grid">${HELP.map(([c, d]) => `<span class="egg-or">${esc(c)}</span><span class="egg-dim">${esc(d)}</span>`).join('')}</div>`);
            say('tab completes, ↑ ↓ walk your history. some things are hidden.', 'egg-dim');
            return;
        case 'whoami':
            say('you: someone who reads catalogs closely.');
            say('me:  catalog@ktlg. We take your product, deconstruct it into a goal (more sales, more eyeballs) and build it into autonomous loops of cataloging. Sloosh makes the pictures. The Warehouse remembers every SKU, test and win.', 'egg-dim');
            return;
        case 'pwd': say('/studio/after-dark'); return;
        case 'cd': say('cd: you are already where the work is.', 'egg-dim'); return;
        case 'date': say(new Date().toString()); say('the loop does not keep office hours.', 'egg-dim'); return;
        case 'echo': say(arg); return;
        case 'ls':
            if (arg === 'skus') {
                print(`<div class="egg-grid">${[
                    ['SKU-0001  cobalt chore jacket', 'look 01 · 5 images · live'],
                    ['SKU-0002  black bomber, raw denim', 'look 02 · 5 images · live'],
                    ['SKU-0003  navy soft suit, knit polo', 'look 03 · 5 images · in QC'],
                    ['SKU-0004  ecru knit, indigo trouser', 'brief · queued for the next batch']
                ].map(([a, b]) => `<span>${esc(a)}</span><span class="egg-dim">${esc(b)}</span>`).join('')}</div>`);
                say('…the rest live in The Warehouse.', 'egg-dim');
            } else if (arg === 'work') {
                const { WORK } = await import('./routes.js');
                print(WORK.map((w) => `<span class="egg-or">${esc(w.slug)}/</span>  <span class="egg-dim">${esc(w.hint)}</span>`).join('\n'));
            } else if (arg === '-a' || arg === '-la' || arg === '-al') {
                print(`<span class="egg-dim">.  ..</span>  <span class="egg-or">.polaroid</span>  skus/  work/  journal/  loop/`);
                if (!secret.get()) { secret.set(); drawChips(); }
                say('found a hidden command: polaroid', 'egg-or');
            } else if (!arg) {
                say('skus/  work/  journal/  loop/');
            } else say(`ls: ${arg}: no such directory. try ls skus`, 'egg-err');
            return;
        case 'loop':
            if (/^(--run|run|-r)$/.test(arg)) {
                const pre = print('');
                const { loopRun } = await fx();
                await loopRun(pre, (s) => say(s, 'egg-dim'));
            } else if (arg === '--help' || !arg) { say('usage: loop --run', 'egg-dim'); say('the page itself is at /loop: type  studio, work, audit  or open the palette with ⌘K.', 'egg-dim'); }
            else say(`loop: unknown flag ${arg}. try loop --run`, 'egg-err');
            return;
        case 'test': {
            const m = /--n[ =]?(\d+)/.exec(arg) || /^(\d+)$/.exec(arg);
            const n = m ? Math.max(4, Math.min(900, +m[1])) : 400;
            if (m && +m[1] !== n) say(`test: kept it to ${n}. the real thing runs bigger.`, 'egg-dim');
            say(`testing ${n} variants of one hero image…`, 'egg-dim');
            const { testN } = await fx();
            const w = await testN(n);
            say(`winner: variant #${w}. it becomes the next brief.`, 'egg-or');
            return;
        }
        case 'drop': {
            say('new drop incoming…', 'egg-dim');
            const { drop } = await fx();
            await peek(drop, 'egg-peek');
            say('the drop is live.', 'egg-or');
            return;
        }
        case 'refresh': {
            say('refreshing every picture on this page…', 'egg-dim');
            const { refresh } = await fx();
            await peek(() => refresh());
            say('refreshed. same SKUs, new light.', 'egg-or');
            return;
        }
        case 'make':
            if (arg === 'it pop') say('make: *** permission denied. try sudo.', 'egg-err');
            else say(`make: *** no rule to make target '${arg || 'it'}'.`, 'egg-err');
            return;
        case 'sudo':
            if (/^make it pop!*$/i.test(arg)) {
                say('[sudo] password for you: ********', 'egg-dim');
                const { pop } = await fx();
                await peek(pop);
                say('popped.', 'egg-or');
            } else say('sudo: this studio only grants one wish. try sudo make it pop', 'egg-dim');
            return;
        case 'night': case 'lights': {
            const on = toggleNight();
            say(on ? 'night shoot on. Esc or night again to bring the lights up.' : 'lights up.', 'egg-dim');
            return;
        }
        case 'palette': closeTerminal(); (await import('./palette.js')).openPalette(); return;
        case 'polaroid': case 'polaroids': case '.polaroid':
            if (!secret.get()) { say(`${head}: command not found. try help`, 'egg-err'); return; }
            say('developing…', 'egg-dim');
            setTimeout(async () => { closeTerminal(); (await import('./polaroid.js')).openPolaroids(); }, 300);
            return;
        case 'work': return leave(arg ? `/#/work/${arg}` : '/#/work', arg ? `work/${arg}` : 'work');
        case 'audit': return leave('/audit', '/audit');
        case 'journal': return leave('/journal', '/journal');
        case 'contact': return leave('/#/contact', 'get in touch');
        case 'studio': case 'home': return leave('/', 'the studio');
        case 'clear': out.replaceChildren(); return;
        case 'exit': case 'quit': case 'logout': closeTerminal(); return;
        case 'rm': say('rm: nothing here gets deleted. The Warehouse remembers.', 'egg-dim'); return;
        case 'hello': case 'hi': say('hello. type help.'); return;
        default:
            say(`${head}: command not found. try help`, 'egg-err');
        }
    }

    const queue = [];
    async function exec(raw) {
        if (busy) { queue.push(raw); return; } // typed while a show runs: it waits its turn
        print(`${PROMPT}${esc(raw)}`, 'egg-cmd');
        if (raw.trim()) { hist.push(raw.trim()); hi = hist.length; }
        busy = true; root.classList.add('egg-term-busy');
        try { await run(raw); } catch (err) { say(String(err?.message || err), 'egg-err'); }
        busy = false;
        if (t) { root.classList.remove('egg-term-busy'); scroll(); if (queue.length) exec(queue.shift()); }
    }

    const complete = () => {
        const v = input.value.replace(/^\s+/, '');
        const hits = [...new Set(all())].filter((c) => c.startsWith(v.toLowerCase()));
        if (!v || !hits.length) return;
        if (hits.length === 1) { input.value = `${hits[0]}${hits[0].includes(' ') ? '' : ' '}`; return; }
        let common = hits[0];
        for (const h of hits) while (!h.startsWith(common)) common = common.slice(0, -1);
        if (common.length > v.length) input.value = common;
        else print(hits.map((h) => `<span class="egg-or">${esc(h)}</span>`).join('   '), 'egg-dim');
    };

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); const v = input.value; input.value = ''; exec(v); }
        else if (e.key === 'Tab') { e.preventDefault(); complete(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) input.value = hist[--hi]; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] ?? ''; }
        else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.replaceChildren(); }
        else if (e.key === 'c' && e.ctrlKey && input.selectionStart === input.selectionEnd && !getSelection()?.toString()) { e.preventDefault(); print(`${PROMPT}${esc(input.value)}^C`, 'egg-cmd'); input.value = ''; }
        requestAnimationFrame(paint);
    });
    line.addEventListener('click', () => input.focus());
    body.addEventListener('click', (e) => { if (e.target === body || e.target === out) { if (!getSelection()?.toString()) input.focus(); } });
    x.addEventListener('click', () => closeTerminal());

    const unlayer = pushLayer(() => closeTerminal());
    t = {
        root, focus: () => input.focus({ preventScroll: true }), exec,
        close: () => {
            unlayer(); unlock();
            vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit);
            root.classList.remove('egg-in');
            setTimeout(() => root.remove(), reduced() ? 200 : 380);
            if (before && before.focus && before !== document.body) before.focus({ preventScroll: true });
        }
    };

    say('catalog@ktlg — autonomous cataloging loops.', 'egg-or');
    say(finePointer() ? 'type help. tab completes, ↑ ↓ for history, esc to leave.' : 'tap a command below, or tap here to type.', 'egg-dim');
    if (finePointer()) t.focus();
    if (first) exec(first);
}

export function closeTerminal() {
    if (!t) return;
    const c = t.close;
    t = null;
    c();
}
