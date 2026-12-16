// The loading screen, after sort-office.com (the owner's reference, 1 Dec 2026): black, and the
// name large in the middle, ctrl. Only the first letter changes, a new typeface every beat (orange every fifth), while the
// first garment loads (in a fixed slot, so the word never jumps); then it settles and the black
// wipes up off the screen. Nothing else on it (the owner had the hairline under it taken off).
//
// It is a splash, shown once a visit (src/model.js keeps a note in sessionStorage): coming back to
// the home from another page skips it, and the page transition alone brings the home in.

/** The faces a letter flickers through (all loaded by index.html); the first is where it settles. */
const FACES = ['f-base', 'f-serif', 'f-bebas', 'f-bric', 'f-light', 'f-mono'];
/** The c is cream; every fifth change it turns orange for that beat (the owner: orange only, and
 * not every time). */
const CREAM = '#f4f2ee', ORANGE = '#d4f55a', ORANGE_EVERY = 5;   // v2: the accent is lime now (the name is the old one)
/** How often the c changes, in ms: every beat it takes a new face. */
const BEAT = 130;
/** The least time the screen stays, in ms, so the name has a moment even when the garment is cached. */
const STAY = 1600;

export class Loader {
    /** @param {HTMLElement} root - The loading screen. */
    constructor(root) {
        this.root = root;
        // only the first letter moves; the rest stay put. Its face changes on a span inside its slot, so the
        // slot (sized in the word's units) never grows or shrinks and nothing beside it shifts
        this.letters = [...root.querySelectorAll('.word i')].slice(0, 1).map((slot) => {
            const glyph = document.createElement('span');
            glyph.textContent = slot.textContent;
            slot.textContent = '';
            slot.append(glyph);
            return glyph;
        });
        this.target = 0;
        this.shown = 0;
        this.done = false;
        this.settling = false;
        this.beat = 0;
        this.born = performance.now();
        const tick = (now) => {
            if (this.done) return;
            // a little every frame, and never slower than a crawl, so it always arrives
            this.shown = Math.min(this.target, this.shown + Math.max(0.004, (this.target - this.shown) * 0.09));
            if (now - this.beat > BEAT) {
                this.beat = now;
                this._flicker();
            }
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    /** Every beat the c takes a different face from the last (never the same twice running, never
     * blank), cream, orange every fifth time; settling, it rests in the base face, in cream. */
    _flicker() {
        const pick = (list, last) => {
            let next = last;
            while (next === last) next = list[(Math.random() * list.length) | 0];
            return next;
        };
        this.changes = (this.changes || 0) + 1;
        for (const letter of this.letters) {
            const face = this.settling ? FACES[0] : pick(FACES, letter.dataset.face);
            const colour = !this.settling && this.changes % ORANGE_EVERY === 0 ? ORANGE : CREAM;
            if (letter.dataset.face) letter.classList.remove(letter.dataset.face);
            letter.classList.add(face);
            letter.dataset.face = face;
            letter.style.color = colour;
            letter.dataset.colour = colour;
        }
    }

    /** @param {number} fraction - How much has loaded, 0..1. It only goes up. */
    set(fraction) {
        this.target = Math.max(this.target, Math.min(1, fraction));
    }

    /** Wait for the first garment, let the c settle, then wipe the screen away.
     * Resolves as it starts to go. */
    async leave() {
        this.target = 1;
        const started = performance.now();
        // (not for ever: a page in the background is not given frames to count with)
        while (this.shown < 0.995 && performance.now() - started < 1500) await new Promise(r => setTimeout(r, 30));
        const left = STAY - (performance.now() - this.born);
        if (left > 0) await new Promise(r => setTimeout(r, left));
        this.settling = true;
        this._flicker();
        await new Promise(r => setTimeout(r, 200));
        this.done = true;
        // the black wipes up and the home rises under it at the same moment
        this.root.classList.add('leave');
        document.body.classList.remove('loading');
        setTimeout(() => this.root.remove(), 700);
    }

    /** No splash this time (it has been seen this visit): the screen goes at once, nothing waits. */
    skip() {
        this.done = true;
        document.body.classList.remove('loading');
        this.root.remove();
    }

    fail(message) {
        this.done = true;
        this.settling = true;
        this._flicker();
        this.root.classList.add('failed');
        this.root.querySelector('.note').textContent = message;
    }
}
