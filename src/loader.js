// The loading screen: a count, and nothing else. The screen fades away when it gets to 100.
//
// The count is eased towards what has really loaded, so it never jumps and never runs ahead.

export class Loader {
    /** @param {HTMLElement} root - The loading screen. */
    constructor(root) {
        this.root = root;
        // one box a digit, all the same width, so the number does not shift as it counts
        this.digits = [...root.querySelectorAll('.count i')];
        this.target = 0;
        this.shown = 0;
        this.done = false;
        const tick = () => {
            if (this.done) return;
            // a little every frame, and never slower than a crawl, so it always arrives
            this.shown = Math.min(this.target, this.shown + Math.max(0.004, (this.target - this.shown) * 0.09));
            this._write(Math.round(this.shown * 100));
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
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
