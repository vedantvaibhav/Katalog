// The loading screen: the count, large in the bottom left, on the studio gradient, and over it a
// terminal line that types `catalog@ktlg:~$ loading the studio…` and then flickers through catalog
// lines as the count climbs. The screen fades away when it gets to 100.
//
// The count is eased towards what has really loaded, so it never jumps and never runs ahead.

const PROMPT = 'catalog@ktlg:~$ ';
const COMMAND = 'loading the studio…';
/** What flickers past under the prompt: the studio being set up, look by look. */
const LINES = [
    'mount studio --gradient ember',
    'sku 001 · look 01 · unpacking gaussians',
    'sku 001 · look 01 · rig figure',
    'sku 001 · recolour indigo / cobalt / ecru',
    'sku 002 · look 02 · queued',
    'sku 003 · look 03 · queued',
    'warehouse · recall last wins',
    'qc 1/2 · ai pass',
    'qc 2/2 · ai pass',
    'qc · human check',
    'sort splats · light the floor',
    'loop · ready'
];

export class Loader {
    /** @param {HTMLElement} root - The loading screen. */
    constructor(root) {
        this.root = root;
        // one box a digit, all the same width, so the number does not shift as it counts
        this.digits = [...root.querySelectorAll('.count i')];
        this.target = 0;
        this.shown = 0;
        this.done = false;
        this.typed = root.querySelector('.term .typed');
        this.flick = root.querySelector('.term .flick');
        this.born = performance.now();
        this.line = -1;
        const tick = (now) => {
            if (this.done) return;
            // a little every frame, and never slower than a crawl, so it always arrives
            this.shown = Math.min(this.target, this.shown + Math.max(0.004, (this.target - this.shown) * 0.09));
            this._write(Math.round(this.shown * 100));
            this._term(now);
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    /** The terminal line: the prompt types itself (fast), then the lines flicker with the count. */
    _term(now) {
        if (!this.typed) return;
        const full = PROMPT + COMMAND;
        const chars = Math.min(full.length, Math.floor((now - this.born) / 22));
        if (this.typed.textContent.length !== chars) {
            this.typed.innerHTML = '';
            const head = full.slice(0, Math.min(chars, PROMPT.length));
            const at = head.indexOf('@');
            if (at >= 0) this.typed.append(head.slice(0, at), Object.assign(document.createElement('i'), { textContent: '@' }), head.slice(at + 1));
            else this.typed.append(head);
            if (chars > PROMPT.length) this.typed.append(Object.assign(document.createElement('span'), { textContent: full.slice(PROMPT.length, chars) }));
        }
        if (chars < full.length || !this.flick) return;
        // one line a step of the count, with a few frames of noise between
        const line = Math.min(LINES.length - 1, Math.floor(this.shown * LINES.length));
        if (line !== this.line) {
            this.line = line;
            this.flickUntil = now + 90;
        }
        const noisy = now < this.flickUntil;
        const text = noisy ? LINES[line].replace(/[a-z0-9]/g, ch => (Math.random() < 0.35 ? '01#/_'[(Math.random() * 5) | 0] : ch)) : LINES[line];
        const label = `${String(Math.round(this.shown * 100)).padStart(3, '0')}  ${text}`;
        if (this.flick.textContent !== label) this.flick.textContent = label;
    }

    _write(percent) {
        const text = String(percent).padStart(this.digits.length, '0');
        this.digits.forEach((digit, i) => {
            if (digit.textContent !== text[i]) digit.textContent = text[i];
        });
    }

    /** @param {number} fraction - How much has loaded, 0..1. It only goes up. */
    set(fraction) {
        this.target = Math.max(this.target, Math.min(1, fraction));
    }

    /** Wait for the count to reach the end, then fade the screen away. Resolves as it starts to go. */
    async leave() {
        this.target = 1;
        const started = performance.now();
        // (not for ever: a page in the background is not given frames to count with)
        while (this.shown < 0.995 && performance.now() - started < 2500) await new Promise(r => setTimeout(r, 40));
        this.done = true;
        this._write(100);
        if (this.flick) this.flick.textContent = `100  ${LINES[LINES.length - 1]}`;
        await new Promise(r => setTimeout(r, 260));
        document.body.classList.remove('loading');
        this.root.classList.add('leave');
        setTimeout(() => this.root.remove(), 1000);
    }

    fail(message) {
        this.done = true;
        this.root.classList.add('failed');
        this.root.querySelector('.note').textContent = message;
    }
}
