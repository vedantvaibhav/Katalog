// "A team that never sleeps." shown as it happens (16 Dec 2026, the owner: "this part has to be
// showcased better"). Once the panel is on screen the clock runs from 11 PM to 8 AM in RUN seconds;
// the moon crosses the night (and is the sun by morning), each line of the log lights up as its
// moment passes, the three counts climb with the clock, and the morning's winner comes up in lime.
// It holds the morning for HOLD seconds, then the night starts again. A faint field of dots twinkles
// behind it all (our dot grid, at night). Off screen it stops; with reduced motion it shows the
// morning, everything done. A sample, not client data: the panel says so.

const NIGHT = 540;          // minutes from 11 PM to 8 AM
const RUN = 10, HOLD = 5;   // seconds

const clock = (min) => {
    const t = (23 * 60 + Math.floor(min)) % (24 * 60);
    const h = Math.floor(t / 60), m = t % 60;
    return { hm: `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`, ap: h >= 12 ? 'PM' : 'AM' };
};
const fmt = (n) => n.toLocaleString('en-US');

/** @param {HTMLElement} panel - the [data-night] panel */
export function startNight(panel) {
    if (!panel) return;
    const hm = panel.querySelector('.ns-hm'), ap = panel.querySelector('.ns-ap');
    const sky = panel.querySelector('.ns-sky');
    const rows = [...panel.querySelectorAll('.ns-feed li')].map((li) => ({ li, at: +li.dataset.at, done: false }));
    const stats = [...panel.querySelectorAll('.ns-stats dt')].map((dt) => ({ dt, to: +dt.dataset.to, shown: -1 }));
    const canvas = panel.querySelector('.ns-stars');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastHM = '';

    function show(min) {
        const p = Math.min(1, min / NIGHT);
        const c = clock(min);
        if (c.hm !== lastHM) { hm.textContent = c.hm; ap.textContent = c.ap; lastHM = c.hm; }
        sky.style.setProperty('--p', p.toFixed(4));
        panel.classList.toggle('is-dawn', p > 0.93);
        for (const r of rows) {
            const done = min >= r.at;
            if (done !== r.done) { r.li.classList.toggle('is-done', done); r.done = done; }
        }
        for (const s of stats) {
            // the counts climb a little unevenly, as work does
            const n = Math.round(s.to * Math.min(1, p ** 0.85 + Math.sin(p * 9) * 0.01 * (1 - p)));
            if (n !== s.shown) { s.dt.textContent = fmt(Math.max(0, n)); s.shown = n; }
        }
    }

    // the dots: a faint grid, a few twinkling (white, now and then lime)
    let dots = [], W = 0, H = 0, ctx = null;
    const DPR = Math.min(2, window.devicePixelRatio || 1);
    function size() {
        if (!canvas) return;
        const r = panel.getBoundingClientRect();
        W = r.width; H = r.height;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        ctx = canvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        const g = 22;
        dots = [];
        for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) {
            const lit = Math.random() < 0.06;
            dots.push({ x, y, lit, lime: lit && Math.random() < 0.25, ph: Math.random() * Math.PI * 2, sp: 0.6 + Math.random() * 1.4 });
        }
    }
    function stars(t) {
        if (!ctx) return;
        ctx.clearRect(0, 0, W, H);
        for (const d of dots) {
            let a = 0.07, r = 1.1;
            if (d.lit) { const k = (Math.sin(t * d.sp + d.ph) + 1) / 2; a = 0.1 + k * 0.6; r = 1.1 + k * 0.6; }
            ctx.fillStyle = d.lime ? `rgba(212,245,90,${a})` : `rgba(255,255,255,${a})`;
            ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2); ctx.fill();
        }
    }
    size();
    new ResizeObserver(() => { size(); stars(performance.now() / 1000); }).observe(panel);

    if (still) { show(NIGHT); stars(0); return; }

    let raf = 0, t0 = 0;
    const frame = (now) => {
        raf = requestAnimationFrame(frame);
        if (!t0) t0 = now;
        const t = ((now - t0) / 1000) % (RUN + HOLD);
        // the night eases out as morning comes, so the winner arrives with a little weight
        const k = Math.min(1, t / RUN);
        show(NIGHT * (1 - (1 - k) ** 1.6));
        stars(now / 1000);
    };
    show(0);
    stars(0);
    new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !raf) { t0 = 0; raf = requestAnimationFrame(frame); }
        if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.35 }).observe(panel);
}
