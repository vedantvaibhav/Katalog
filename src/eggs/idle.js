// Idle 45 s on any page: a quiet toast in the corner, a playful counter of images "made while
// you were away", counting up gently. Once per page view. It says it is for fun: no client data.
import { toast, reduced, stack } from './util.js';

const IDLE_MS = 45000;

export function startIdle() {
    let timer = 0, shown = null, count = 1284, tick = 0;
    const fmt = (n) => n.toLocaleString('en-US');
    const show = () => {
        if (document.hidden || stack.length) return arm();
        shown = toast(`The loop is still running: <b class="egg-idle-n">${fmt(count)}</b> images made while you were away.<small>A playful counter. The real loop is at /loop.</small>`, 0);
        const n = shown.el.querySelector('.egg-idle-n');
        if (!reduced()) tick = setInterval(() => { count += 1 + Math.floor(Math.random() * 3); n.textContent = fmt(count); }, 1400);
    };
    const arm = () => { clearTimeout(timer); timer = setTimeout(show, IDLE_MS); };
    const wake = () => {
        if (shown) {
            const s = shown; shown = null;
            clearInterval(tick);
            setTimeout(s.close, 2600); // let them read it, then go
            done();
            return;
        }
        arm();
    };
    const evs = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'];
    const done = () => { for (const e of evs) removeEventListener(e, wake, true); document.removeEventListener('scroll', wake, true); clearTimeout(timer); };
    for (const e of evs) addEventListener(e, wake, { passive: true, capture: true });
    document.addEventListener('scroll', wake, { passive: true, capture: true });
    arm();
}
