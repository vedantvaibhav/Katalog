// "A team that never sleeps." as a short film (16 Dec 2026, the owner: "it should be like a proper
// video playing with a lot of animation… a story video playing in 2D", as the loop's scenes are).
// Six scenes, one after another, each a small drawing on our dot grid that plays for DUR seconds:
//   1 watch   three product pages, a band of green dots reads down each, a tick when it is read
//   2 rivals  a rival's price drops, a ping goes out, your page answers with an offer
//   3 make    your best seller alone, then a wall of new takes of it, the best one ringed
//   4 copy    its title rewritten, letter by letter
//   5 page    the size guide lifts from under the fold to above it
//   6 winner  your photo against a take, two columns of dots; the take wins and is shipped
// A bar for each scene runs along the top (a tap plays that scene); the scene's time and line sit in
// an ink pill at the foot. It plays only while on screen; with reduced motion it does not play on its
// own, each scene shows its end, and the bars step through them. All the drawing is in site.css (.nf-*).

const DUR = 4.6;   // seconds a scene

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
    watch: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    rivals: svg('<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>'),
    make: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    copy: svg('<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>'),
    page: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    winner: svg('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
};
const TICK = svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
const pic = (slug) => `<img src="/wardrobe/props/${slug}.webp" alt="" width="720" height="900" loading="lazy" decoding="async" draggable="false">`;
const im = (slug, bg = '') => `<span class="nf-im"${bg ? ` style="background:${bg}"` : ''}>${pic(slug)}</span>`;
const lines = (a = 70, b = 46) => `<span class="nf-bar" style="top:63%;width:${a}%"></span><span class="nf-bar" style="top:70%;width:${b}%"></span>`;

const SCENES = [
    {
        key: 'watch', time: '11:12 PM', line: 'Reads every product page you have.',
        html: ['protein', 'ring', 'serum'].map((s, i) => `
            <div class="nf-card nf-watch-k" style="left:${9 + i * 28}%">${im(s)}${lines()}
                <span class="nf-price" style="top:78%">$49</span><span class="nf-buy"></span>
                <span class="nf-scan" style="--d:${0.2 + i * 1.05}s"></span></div>
            <span class="nf-tick nf-pop" style="left:calc(${9 + i * 28 + 25}% - 1.8cqw);top:calc(13% - 1.2cqw);--d:${1.15 + i * 1.05}s">${TICK}</span>`).join(''),
    },
    {
        key: 'rivals', time: '11:42 PM', line: 'Sees a rival cut their price.',
        html: `
            <div class="nf-card" style="left:12%">${im('protein')}${lines()}
                <span class="nf-price" style="top:77%;font-size:1.9cqw">$49</span><span class="nf-buy"></span></div>
            <span class="nf-tag nf-pop" style="left:13.5%;top:15%;--d:2.5s;background:var(--lime)">Bundle offer added</span>
            <span class="nf-tag" style="left:12%;top:83%">Your page</span>
            <div class="nf-card" style="left:60%">${im('protein', '#eceae6')}${lines(60, 52)}
                <span class="nf-old">$49</span><span class="nf-new">$39</span><span class="nf-buy" style="background:#9a9a96"></span></div>
            <span class="nf-tag" style="left:60%;top:83%">A rival</span>
            <span class="nf-ping" style="left:68%;top:62%;--d:1.6s"></span><span class="nf-ping" style="left:68%;top:62%;--d:1.95s"></span>
            <span class="nf-wire" style="left:41%;width:18%"></span>`,
    },
    {
        key: 'make', time: '01:15 AM', line: 'Makes new takes on your best seller.',
        html: (() => {
            const bgs = ['#dcf78a', '#e4dcff', '#cfe2ff', '#fbf0a4', '#ffd6ec', '#f3f3f0', '#141414', '#c8f25a', '#ffffff', '#e4dcff', '#fbf0a4', '#cfe2ff', '#ffd6ec', '#22c55e', '#f3f3f0'];
            let t = '';
            for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
                const i = r * 5 + c;
                t += `<span class="nf-tile${i === 7 ? ' is-best' : ''}" style="left:${14.6 + c * 14.4}cqw;top:${4 + r * 14.4}cqw;--bg:${bgs[i]};--r:${((i * 37) % 30) - 15}deg;--k:${0.85 + ((i * 13) % 4) * 0.08};--d:${1 + ((i * 7) % 15) * 0.07}s">${pic('ring')}</span>`;
            }
            return t + `<div class="nf-hero-tile">${pic('ring')}</div>`;
        })(),
    },
    {
        key: 'copy', time: '03:08 AM', line: 'Rewrites the titles that do not sell.',
        html: `
            <div class="nf-card">${im('ring', '#fbf0a4')}
                <span class="nf-field" style="top:13%">Title</span>
                <span class="nf-title" data-from="Gold Ring 18K" data-to="A solid gold ring, made to stack"></span>
                <span class="nf-tick nf-pop" style="--d:3.6s">${TICK}</span>
                <span class="nf-field" style="top:52%">Description</span>
                <span class="nf-bar" style="left:48%;top:60%;width:40%"></span><span class="nf-bar" style="left:48%;top:66%;width:44%"></span><span class="nf-bar" style="left:48%;top:72%;width:30%"></span>
                <span class="nf-price" style="left:48%;top:82%">$240</span></div>`,
    },
    {
        key: 'page', time: '05:47 AM', line: 'Moves what shoppers need above the fold.',
        html: `
            <div class="nf-card nf-pagecard">
                <span class="nf-blk" style="top:4%;height:36%;background:var(--fill)"></span>
                <span class="nf-blk" style="top:44%;height:5%;right:30%;--to:260%"></span>
                <span class="nf-blk" style="top:52%;height:4%;right:55%;--to:325%"></span>
                <span class="nf-blk" style="top:59%;height:4%;right:40%;--to:325%"></span>
                <span class="nf-blk is-guide" style="top:73%;height:10%;--to:-290%">Size guide</span>
                <span class="nf-blk" style="top:88%;height:7%;background:var(--ink);border-radius:999px"></span></div>
            <div class="nf-fold"><span>The fold</span></div>`,
    },
    {
        key: 'winner', time: '07:55 AM', line: 'A take beats your photo. You approve, it ships.',
        html: `
            <div class="nf-vs" style="left:12%">${pic('serum')}<span class="nf-tag">Your photo</span></div>
            <div class="nf-vs is-win" style="left:40%;--bg:#dcf78a">${pic('serum')}<span class="nf-tag">A take</span></div>
            <span class="nf-meter" style="left:12%"><b style="--w:46%"></b></span>
            <span class="nf-meter" style="left:40%"><b style="--w:88%;--c:var(--green)"></b></span>
            <span class="nf-ship"><i>${TICK}</i>Approve and ship</span>
            <span class="nf-shipped">Live on your store.</span>
            <svg class="nf-hand" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 7-6 2-3 6z" fill="currentColor" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
    },
];

/** @param {HTMLElement} panel - the [data-night] panel */
export function startNight(panel) {
    const film = panel?.querySelector('.ns-film');
    if (!film) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    film.style.setProperty('--dur', `${DUR}s`);
    film.innerHTML = `
        <div class="nf-bars">${SCENES.map((s, i) => `<button type="button" aria-label="Scene ${i + 1}: ${s.line}"></button>`).join('')}</div>
        <div class="nf-stage">${SCENES.map((s) => `<div class="nf-scene nf-${s.key}" aria-hidden="true">${s.html}</div>`).join('')}</div>
        <p class="nf-cap" aria-live="polite"><i aria-hidden="true"></i><time></time><span></span></p>`;
    const bars = [...film.querySelectorAll('.nf-bars button')];
    const scenes = [...film.querySelectorAll('.nf-scene')];
    const cap = film.querySelector('.nf-cap');
    const [capIcon, capTime, capLine] = [cap.querySelector('i'), cap.querySelector('time'), cap.querySelector('span')];

    let at = -1, timer = 0, typing = 0, onScreen = false;

    // the copy scene types its new title over the old one
    function type(el) {
        clearInterval(typing);
        const from = el.dataset.from, to = el.dataset.to;
        if (still) { el.textContent = to; return; }
        el.innerHTML = `${from}<span class="caret"></span>`;
        let phase = 0, n = 0;
        const t0 = performance.now();
        typing = setInterval(() => {
            const t = (performance.now() - t0) / 1000;
            if (phase === 0 && t > 0.7) { phase = 1; el.innerHTML = `<span class="gone">${from}</span><span class="caret"></span>`; }
            else if (phase === 1 && t > 1.2) phase = 2;
            else if (phase === 2) {
                n = Math.min(to.length, n + 1);
                el.innerHTML = `${to.slice(0, n)}<span class="caret"></span>`;
                if (n === to.length) clearInterval(typing);
            }
        }, 45);
    }

    function play(i) {
        clearTimeout(timer);
        const prev = scenes[at];
        at = (i + SCENES.length) % SCENES.length;
        const now = scenes[at];
        if (prev && prev !== now) {
            prev.classList.remove('is-on');
            prev.classList.add('is-leaving');
            setTimeout(() => prev.classList.remove('is-leaving'), 500);
        }
        now.classList.remove('is-on', 'is-leaving');
        void now.offsetWidth;   // so its animations start again from the top
        now.classList.add('is-on');
        bars.forEach((b, k) => {
            b.classList.toggle('is-done', k < at || (still && k === at));
            b.classList.remove('is-on');
            b.setAttribute('aria-current', k === at ? 'true' : 'false');
        });
        void bars[at].offsetWidth;
        if (!still) bars[at].classList.add('is-on');
        const s = SCENES[at];
        cap.classList.add('is-swap');
        setTimeout(() => {
            capIcon.innerHTML = ICON[s.key]; capTime.textContent = s.time; capLine.textContent = s.line;
            cap.classList.remove('is-swap');
        }, prev ? 220 : 0);
        const title = now.querySelector('.nf-title');
        if (title) type(title);
        if (!still && onScreen) timer = setTimeout(() => play(at + 1), DUR * 1000);
    }

    bars.forEach((b, k) => b.addEventListener('click', () => play(k)));
    play(still ? SCENES.length - 1 : 0);
    if (still) return;

    new IntersectionObserver(([e]) => {
        onScreen = e.isIntersecting;
        film.classList.toggle('is-paused', !onScreen);
        // coming on screen starts the film from its first scene
        if (onScreen) play(0);
        else clearTimeout(timer);
    }, { threshold: 0.4 }).observe(film);
}
