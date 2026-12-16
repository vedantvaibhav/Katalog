// The home's hero: the studio (16 Dec 2026, after the hero lab's D). The owner sent a reference (a soda
// can floating in a periwinkle studio, a glow in the middle) and said: this kind of background; very
// different products, a mix of clothes and other things; detailed ones; slow, smooth motion; "I want
// the elements to come from right to left and keep on going in that manner only, not everything
// should be visible… it should just come in center."
//
// So: a procession. Looped turns with alpha pass through the box from right to left, one at a time:
// each comes in small and soft at the right edge, grows and sharpens as it reaches the middle, lingers
// there, and leaves small and soft at the left. Only the one in the middle and a part of its two
// neighbours are ever in view. It never stops: it only slows while one is in the middle.
//
// The garments are the Cycles renders in public/wardrobe/. The products are made in Sloosh (a
// photoreal picture, then a 5 s turn from it that starts and ends on that picture, its flat
// background cut out frame by frame): public/wardrobe/gen/. Plain DOM and <video>: no WebGL.

const ua = navigator.userAgent;
const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const safari = /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|Android/.test(ua);
const EXT = iOS || safari ? 'mp4' : 'webm';   // HEVC with alpha for Safari and iOS, VP9 with alpha elsewhere

// where each loop sits in its 4:5 frame ([top, bottom, left, right] of its alpha, over the whole turn),
// its size beside the others (k), its aisle and name
const ITEMS = [
    { src: 'gen/sneaker', k: 0.66, aisle: 'Sneakers', name: 'Everyday runner', box: [0.274, 0.726, 0.054, 0.946] },
    { src: 'trench', k: 1, aisle: 'Outerwear', name: 'Pinstripe trench', box: [0.113, 0.899, 0.153, 0.852] },
    { src: 'gen/perfume', k: 0.62, aisle: 'Fragrance', name: 'Eau de parfum', box: [0.054, 0.946, 0.194, 0.806] },
    { src: 'maxi-dress', k: 1, aisle: 'Dresses', name: 'Jersey maxi', box: [0.125, 0.883, 0.045, 0.931] },
    { src: 'gen/headphones', k: 0.66, aisle: 'Audio', name: 'Studio headphones', box: [0.071, 0.929, 0.054, 0.946] },
    { src: 'puffer-gloss', k: 0.8, aisle: 'Jackets', name: 'Gloss puffer', box: [0.168, 0.85, 0.143, 0.853] },
    { src: 'gen/serum', k: 0.62, aisle: 'Skincare', name: 'Vitamin C serum', box: [0.054, 0.946, 0.309, 0.691] },
    { src: 'satin-dress', k: 0.92, aisle: 'Eveningwear', name: 'Satin gown', box: [0.231, 0.777, 0.093, 0.826] },
    { src: 'gen/handbag', k: 0.66, aisle: 'Bags', name: 'Top-handle bag', box: [0.09, 0.91, 0.054, 0.946] },
    { src: 'wide-pants', k: 1, aisle: 'Trousers', name: 'Python wide-legs', box: [0.15, 0.92, 0.175, 0.875] },
    { src: 'gen/watch', k: 0.6, aisle: 'Watches', name: 'Field watch', box: [0.147, 0.853, 0.054, 0.946] },
    { src: 'bomber', k: 0.72, aisle: 'Jackets', name: 'Bomber', box: [0.258, 0.743, 0.12, 0.884] },
    { src: 'gen/protein', k: 0.62, aisle: 'Protein', name: 'Whey isolate', box: [0.054, 0.946, 0.138, 0.862] },
    { src: 'swirl-dress', k: 0.92, aisle: 'Dresses', name: 'Spiral midi', box: [0.257, 0.833, 0.083, 0.933] },
    { src: 'gen/lipstick', k: 0.56, aisle: 'Beauty', name: 'Coral lipstick', box: [0.054, 0.946, 0.339, 0.661] },
    { src: 'hood-puffer', k: 0.8, aisle: 'Jackets', name: 'Hood puffer', box: [0.21, 0.84, 0.142, 0.875] },
];

const STEP = 5.6;       // seconds from one in the middle to the next
const MOVE = 1.25;      // of which the move itself: quick, so most of the step is a hold (the owner, 17 Dec 2026: "snappier… stay a bit longer")
const HOLD = STEP - MOVE;
const DRIFT = 0.035;    // how far it drifts while held, in items: it never quite stops
const RATE = 0.7;       // the loops play slower than they were made: slow motion
const BASE = 500;       // a frame is laid out 400 × 500 and scaled into place
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// the move: away fast, then a long soft landing (an ease-in-out weighted to the start)
const snap = (t) => (t < 0.35 ? 0.5 * Math.pow(t / 0.35, 2.4) : 1 - 0.5 * Math.pow((1 - t) / 0.65, 2.4));

/**
 * Starts the procession in `box` (which holds .st-glow and .st-tag, the pill naming the aisle in the middle).
 * @param {{ box: HTMLElement, base?: string }} opts
 * @returns {{ ready: (onProgress?: (p: number) => void) => Promise<void>, pause: (covered: boolean) => void }}
 * ready resolves once the first product's still has arrived (2.5 s at most); pause(true) stops it while
 * a sheet covers the home.
 */
export function startStudio({ box, base = '/' }) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tag = box.querySelector('.st-tag');
    const N = ITEMS.length;
    const url = (it) => `${base}wardrobe/${it.src}`;
    const els = ITEMS.map((it, i) => {
        const el = document.createElement('div');
        el.className = 'st-item';
        el.style.width = `${BASE * 0.8}px`;
        el.style.display = 'none';
        el.style.setProperty('--bob', `${6 + (i * 1.7) % 3.5}s`);
        el.style.setProperty('--bd', `${-((i * 2.3) % 6)}s`);
        el.style.setProperty('--tilt', `${1.5 + (i % 3) * 0.7}deg`);
        el.innerHTML = still ? '<div class="bob"><img alt=""></div>' : '<div class="bob"><video muted loop playsinline preload="auto"></video></div>';
        box.appendChild(el);
        return { el, v: el.querySelector('video'), img: el.querySelector('img'), it, shown: false, loaded: false };
    });
    // a loop is fetched only as it nears the box: sixteen of them are about 20 MB
    const load = (e) => {
        if (e.loaded) return;
        e.loaded = true;
        if (e.img) { e.img.src = `${url(e.it)}.webp`; return; }
        e.v.poster = `${url(e.it)}.webp`;
        e.v.defaultPlaybackRate = RATE;
        e.v.src = `${url(e.it)}.${EXT}`;
        e.v.playbackRate = RATE;
    };

    let W = 1, H = 1, tall = false;
    const measure = () => { const r = box.getBoundingClientRect(); W = r.width || 1; H = r.height || 1; tall = W / H < 1.3; };
    measure();

    let clock = 0, shownTag = -1, running = false, last = 0;
    /** Where the procession is, in items: whole numbers have one exactly in the middle. Each step is a
     * hold (one in the middle, drifting a touch) and then a quick move to the next. */
    const pos = () => {
        const n = Math.floor(clock / STEP), t = clock - n * STEP;
        return n + (t < HOLD ? DRIFT * (t / HOLD) : DRIFT + (1 - DRIFT) * snap((t - HOLD) / MOVE));
    };

    function draw() {
        const p = pos();
        const gap = tall ? 0.74 : 0.45;                // a neighbour's middle, as a share of the width from the centre
        const hMid = tall ? 0.62 : 0.8, wMid = tall ? 0.78 : 0.34;
        let mid = 0, best = 9;
        els.forEach((e, i) => {
            let k = (((i - p) % N) + N) % N;           // 0 in the middle, 1 the next to come (on the right)
            if (k > N / 2) k -= N;
            const d = Math.abs(k);
            if (k > -1.8 && k < 2.8) load(e);          // the ones in view, and the next to come
            const on = d < 1.75;
            if (on !== e.shown) {
                e.shown = on;
                e.el.style.display = on ? '' : 'none';
                if (e.v) (on && running ? e.v.play().catch(() => {}) : e.v.pause());
            }
            if (!on) return;
            if (d < best) { best = d; mid = i; }
            const [top, bottom, left, right] = e.it.box;
            const near = 1 - smooth(Math.min(1, d));   // 1 in the middle, 0 a place away
            const size = 0.46 + 0.54 * near;
            const scale = Math.min((hMid * H * e.it.k) / ((bottom - top) * BASE), (wMid * W) / ((right - left) * BASE * 0.8)) * size;
            const cx = W * (0.5 + gap * k), cy = H * (0.5 - 0.05 * Math.sin(k * 1.4));
            const x = cx - BASE * 0.8 * scale * (left + right) / 2, y = cy - BASE * scale * (top + bottom) / 2;
            e.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(4)})`;
            const blur = Math.round((1 - near) * 7 * 2) / 2;
            e.el.style.filter = blur ? `blur(${blur}px)` : '';
            e.el.style.opacity = d > 1.25 ? String(Math.max(0, 1 - (d - 1.25) / 0.45).toFixed(2)) : '';
            e.el.style.zIndex = String(10 - Math.round(d * 4));
            e.el.style.setProperty('--d', String(0.3 + near * 0.5));
        });
        if (tag && mid !== shownTag && best < 0.3) {
            shownTag = mid;
            tag.classList.add('is-swap');
            setTimeout(() => { name(mid); tag.classList.remove('is-swap'); }, 350);
        }
    }
    // the pill names the aisle only, one word (the owner, 17 Dec 2026)
    const name = (i) => { if (tag) tag.textContent = ITEMS[i].aisle; };
    function frame(now) {
        if (!running) return;
        clock += Math.min(0.05, (now - last) / 1000);
        last = now;
        draw();
        requestAnimationFrame(frame);
    }
    name(0);
    shownTag = 0;
    draw();
    new ResizeObserver(() => { measure(); draw(); }).observe(box);

    // it plays only while the box is on screen, the tab is in front and no sheet covers the home
    let seen = false, covered = false;
    const sync = () => {
        const yes = seen && !covered && !document.hidden && !still;
        if (yes === running) return;
        running = yes;
        els.forEach((e) => { if (e.v) (yes && e.shown ? e.v.play().catch(() => {}) : e.v.pause()); });
        if (yes) { last = performance.now(); requestAnimationFrame(frame); }
    };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.2 }).observe(box);
    document.addEventListener('visibilitychange', sync);

    // a little movement with the pointer, the middle one most
    if (!still && matchMedia('(pointer: fine)').matches) {
        box.addEventListener('pointermove', (e) => {
            const r = box.getBoundingClientRect();
            box.style.setProperty('--px', `${(((e.clientX - r.left) / r.width) - 0.5) * -28}px`);
            box.style.setProperty('--py', `${(((e.clientY - r.top) / r.height) - 0.5) * -16}px`);
        });
        box.addEventListener('pointerleave', () => { box.style.setProperty('--px', '0px'); box.style.setProperty('--py', '0px'); });
    }

    const first = new Promise((resolve) => {
        const im = new Image();
        im.onload = im.onerror = () => resolve();
        im.src = `${url(ITEMS[0])}.webp`;
    });
    return {
        ready: (onProgress) => Promise.race([first, new Promise((r) => setTimeout(r, 2500))]).then(() => { onProgress?.(1); }),
        pause: (c) => { covered = !!c; sync(); },
        els,
        get clock() { return clock; },
        set clock(v) { clock = v; draw(); },
    };
}
