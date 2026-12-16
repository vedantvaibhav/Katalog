// The wardrobe: the home page's rail of garments (branch home-wardrobe, an experiment).
//
// Each garment is a seamless loop rendered in Blender on a ghost body (the session folder's
// wardrobe/), with a transparent background, as two videos: VP9 with alpha for Chrome, Edge and
// Firefox, HEVC with alpha for Safari and everything on iOS. They all float in the one studio
// gradient (the owner wants the backdrop to stay put, not change with each garment).
//
// One garment fills the middle and plays; the next one waits small in the bottom-right corner
// (after a reference the owner sent). Any scroll, on either axis, on a trackpad or wheel, moves
// exactly one garment, however long the gesture: the one in the middle rises off to the top left,
// shrinking and fading, while the one in the corner grows into the middle and the one after it
// appears in the corner. Back runs the same path the other way. Drag, swipe, the arrow keys and
// a click on the corner garment move it too. It goes round for ever. There is no caption.

/** @typedef {{slug: string, title: string, fabric: string, motion: string}} Look */

const wrap = (x, n) => ((x % n) + n) % n;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// Safari and every browser on iOS (all WebKit) play HEVC with alpha; the rest play VP9 with alpha
const ua = navigator.userAgent;
const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const safari = /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|Android/.test(ua);
const EXT = iOS || safari ? 'mp4' : 'webm';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// the phone layout in site.css: the frame sits dead centre and the links run along the foot
const phone = matchMedia('(max-width: 760px), (max-aspect-ratio: 3/4)');

const STEP_MS = 460;

/** Garments whose loop sits off centre in its frame, nudged across, as a fraction of the frame's
 * width (the jersey maxi's hem swings out to the right, so its body sits left of centre). */
const NUDGE = { 'maxi-dress': 0.07 };

export class Wardrobe {
    /** Where the rail is, in garments (fractional while it moves). */
    pos = 0;
    /** The step under way: {from, to, t0, dur}. */
    anim = null;

    /**
     * @param {HTMLElement} rail - The rail element (full screen).
     * @param {Look[]} looks - The garments, in order.
     * @param {{base: string}} opts
     */
    constructor(rail, looks, { base }) {
        this.rail = rail;
        this.looks = looks;
        this.base = base;
        this.n = looks.length;
        this.paused = false;

        this.slides = looks.map((look, i) => {
            const fig = document.createElement('figure');
            fig.className = look.still ? 'look still' : 'look';
            // a still's shadow sits at its own base, as wide as it is (products.json: foot, width)
            if (look.foot) fig.style.setProperty('--foot', look.foot);
            if (look.width) fig.style.setProperty('--wide', look.width);
            fig.setAttribute('role', 'group');
            fig.setAttribute('aria-roledescription', 'slide');
            fig.setAttribute('aria-label', `${i + 1} of ${this.n}: ${look.title}, ${look.fabric}`);
            const shadow = document.createElement('div');
            shadow.className = 'shadow';
            const poster = document.createElement('img');
            poster.alt = '';
            poster.decoding = 'async';
            poster.draggable = false;
            const video = document.createElement('video');
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.preload = 'none';
            video.setAttribute('aria-hidden', 'true');
            video.addEventListener('playing', () => fig.classList.add('playing'));
            fig.append(shadow, poster, video);
            rail.append(fig);
            return { fig, poster, video, look, loaded: false, posterSet: false };
        });

        this.bindInput();
        this.measure();
        window.addEventListener('resize', () => this.measure());
    }

    /** Loads the first garment's poster and enough of its video to play; reports 0..1. */
    async ready(onProgress = () => {}) {
        const first = this.slides[0];
        this.setPoster(first);
        this.setPoster(this.slides[1 % this.n]);
        await new Promise(resolve => {
            if (first.poster.complete) resolve();
            first.poster.onload = first.poster.onerror = resolve;
        });
        onProgress(0.4);
        if (reduced.matches || first.look.still) return;
        this.load(first);
        await new Promise(resolve => {
            const v = first.video;
            const done = () => resolve();
            v.addEventListener('canplaythrough', done, { once: true });
            v.addEventListener('error', done, { once: true });
            // a slow connection does not hold the page up: the poster stands in meanwhile
            setTimeout(done, 6000);
            const tick = () => {
                if (v.buffered.length && v.duration) onProgress(0.4 + 0.6 * Math.min(1, v.buffered.end(0) / v.duration));
                if (v.readyState < 4) requestAnimationFrame(tick);
            };
            tick();
        });
    }

    start() {
        const frame = () => {
            this.update();
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }

    /** Pages open over the home page: stop the videos underneath. */
    pause(open) {
        this.paused = open;
        for (const s of this.slides) if (open) s.video.pause();
    }

    /** Where the rail comes to rest. */
    get target() {
        return this.anim ? this.anim.to : Math.round(this.pos);
    }

    /** Moves `d` garments on (negative goes back), from wherever it is now. */
    step(d) {
        this.go(this.target + d);
    }

    go(to) {
        if (to === this.pos) { this.anim = null; return; }
        const dur = reduced.matches ? 0 : STEP_MS * Math.min(1.4, Math.max(0.5, Math.abs(to - this.pos)));
        this.anim = { from: this.pos, to, t0: performance.now(), dur };
    }

    setPoster(s) {
        if (s.posterSet) return;
        s.posterSet = true;
        // a still (a product, v2) lives in wardrobe/products/ and has no video
        s.poster.src = `${this.base}wardrobe/${s.look.still ? 'products/' : ''}${s.look.slug}.webp`;
    }

    load(s) {
        if (s.loaded || s.look.still) return;
        s.loaded = true;
        s.video.preload = 'auto';
        s.video.src = `${this.base}wardrobe/${s.look.slug}.${EXT}`;
    }

    unload(s) {
        if (!s.loaded) return;
        s.loaded = false;
        s.video.pause();
        s.video.removeAttribute('src');
        s.video.load();
        s.fig.classList.remove('playing');
    }

    /** The garment waiting in the corner. */
    get next() {
        return this.slides[wrap(this.target + 1, this.n)];
    }

    bindInput() {
        const rail = this.rail;
        const blocked = () => this.paused || document.body.classList.contains('menu-open');

        // wheel and trackpad: one gesture is one garment. A trackpad keeps sending a fading stream
        // of events after the fingers lift, so a new step needs a pause in the stream, or a sharp
        // rise in it (a fresh swipe on top of the old one's tail) once the last step has landed.
        let last = 0;
        let lastMag = 0;
        window.addEventListener('wheel', (e) => {
            if (blocked()) return;
            const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
            const mag = Math.abs(d);
            const now = performance.now();
            const fresh = now - last > 160 || (!this.anim && mag > 12 && mag > lastMag * 1.8);
            last = now;
            lastMag = mag;
            if (fresh && mag >= 2) this.step(Math.sign(d));
        }, { passive: true });

        // drag and swipe: the rail follows the finger, then carries on or falls back on release
        let drag = null;
        rail.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            drag = { x: e.clientX, y: e.clientY, pos: this.pos, v: 0, lx: e.clientX, lt: performance.now(), on: false };
            rail.setPointerCapture(e.pointerId);
        });
        rail.addEventListener('pointermove', (e) => {
            if (!drag) return;
            const dx = e.clientX - drag.x;
            if (!drag.on && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) {
                drag.on = true;
                this.anim = null;
                rail.classList.add('dragging');
            }
            if (!drag.on) return;
            const now = performance.now();
            drag.v = (e.clientX - drag.lx) / Math.max(1, now - drag.lt);
            drag.lx = e.clientX;
            drag.lt = now;
            this.pos = drag.pos - dx / this.dragSpan();
        });
        const end = (e) => {
            if (!drag) return;
            if (drag.on) {
                // a short drag or a flick goes on to the next garment; anything less falls back
                const moved = this.pos - drag.pos;
                const flick = -drag.v;
                const dir = Math.abs(flick) > 0.3 ? Math.sign(flick) : Math.abs(moved) > 0.12 ? Math.sign(moved) : 0;
                this.go(Math.round(drag.pos) + dir);
            } else if (e.type === 'pointerup') {
                const dy = e.clientY - drag.y;
                if (e.pointerType !== 'mouse' && Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(e.clientX - drag.x)) {
                    // a finger swiped up or down: one garment, as a scroll is with a wheel (the page
                    // itself does not scroll, so this is what a thumb tries first)
                    if (!blocked()) this.step(dy < 0 ? 1 : -1);
                } else {
                    // a tap on the garment in the corner brings it in
                    const r = this.next.fig.getBoundingClientRect();
                    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) this.step(1);
                }
            }
            drag = null;
            rail.classList.remove('dragging');
        };
        rail.addEventListener('pointerup', end);
        rail.addEventListener('pointercancel', end);

        window.addEventListener('keydown', (e) => {
            if (blocked() || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') this.step(1);
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') this.step(-1);
        });
    }

    /** How far a drag goes for one garment, in pixels. */
    dragSpan() {
        return Math.min(520, window.innerWidth * 0.45);
    }

    /** Works out the poses: where a garment sits for each place on the rail (`d`, in garments
     * from the middle), as offsets from the frame's own place in the middle of the screen. */
    measure() {
        const fig = this.slides[0]?.fig;
        this.frame = fig?.offsetWidth || 600;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const h = fig?.offsetHeight || vh * 0.84;
        const small = phone.matches;
        // the frame's centre: site.css nudges it a little below the middle on a wide screen
        const cy = vh / 2 + (small ? 0 : 0.03 * h);
        // the corner: the frame is mostly clear air, so it is drawn larger than the garment looks
        const th = small ? Math.min(150, vh * 0.2) : Math.max(150, Math.min(260, vh * 0.27));
        const margin = small ? 10 : 22;
        const bottom = small ? 84 : 14;     // on a phone it sits above the two links at the foot
        const ts = th / h;
        // the frame's middle across: 60% of the width on a wide screen (site.css .look), the middle on a phone
        const cx = small ? vw / 2 : vw * 0.6;
        const tx = vw - margin - (th * 0.8) / 2 - cx;
        const ty = vh - bottom - th / 2 - cy;
        this.poses = [
            { d: -1, x: -0.3 * vw, y: -0.34 * vh, s: 0.6, o: 0, b: 12 },
            { d: -0.5, x: -0.13 * vw, y: -0.15 * vh, s: 0.8, o: 0.35, b: 6 },
            { d: 0, x: 0, y: 0, s: 1, o: 1, b: 0 },
            { d: 1, x: tx, y: ty, s: ts, o: 1, b: 0 },
            { d: 2, x: tx, y: ty, s: ts * 0.5, o: 0, b: 0 },
        ];
    }

    pose(d) {
        const p = this.poses;
        if (d <= p[0].d) return p[0];
        if (d >= p[p.length - 1].d) return p[p.length - 1];
        let i = 0;
        while (d > p[i + 1].d) i++;
        const a = p[i], b = p[i + 1];
        const t = (d - a.d) / (b.d - a.d);
        return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), s: lerp(a.s, b.s, t), o: lerp(a.o, b.o, t), b: lerp(a.b, b.b, t) };
    }

    update() {
        if (this.anim) {
            const { from, to, t0, dur } = this.anim;
            const t = dur ? Math.min(1, (performance.now() - t0) / dur) : 1;
            this.pos = lerp(from, to, ease(t));
            if (t >= 1) { this.pos = to; this.anim = null; }
        }

        const n = this.n;
        for (let i = 0; i < n; i++) {
            const s = this.slides[i];
            const d = wrap(i - this.pos + n / 2, n) - n / 2;     // -n/2 .. n/2: where it sits
            const ad = Math.abs(d);
            if (d > -1 && d < 2) {
                const p = this.pose(d);
                const x = p.x + (NUDGE[s.look.slug] || 0) * this.frame * p.s;
                s.fig.style.transform = `translate(${x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${p.s.toFixed(4)})`;
                s.fig.style.opacity = p.o.toFixed(3);
                s.fig.style.filter = p.b > 0.05 ? `blur(${p.b.toFixed(2)}px)` : '';
                s.fig.style.zIndex = String(d < 0.5 ? 3 : 2);
                s.fig.style.visibility = 'visible';
            } else {
                s.fig.style.visibility = 'hidden';
            }
            // load what is near, play what is in the middle, let go of what is far
            if (d > -1.5 && d < 2.5) this.setPoster(s);
            if (!reduced.matches && d > -1.2 && d < 1.2) this.load(s);
            if (ad > 3.5) this.unload(s);
            const play = ad < 0.6 && !this.paused && !reduced.matches && !document.hidden;
            if (play && s.video.paused && s.loaded) s.video.play().catch(() => {});
            else if (!play && !s.video.paused) s.video.pause();
            s.fig.setAttribute('aria-hidden', ad > 0.5 ? 'true' : 'false');
        }
    }
}
