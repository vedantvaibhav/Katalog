// The wheel's six stages, each shown rather than illustrated with a photo (the owner, 2 Dec 2026:
// "instead of just using six random images, have it showcase what we're telling there in some sort
// of an animation"). A scene is a small drawing in a 400 x 400 box, scaled to its circle by the
// wheel (transform: scale, so nothing inside is laid out again as the circle grows): soft fill,
// white, ink, and orange once. Its pictures are the nine looks of the one product (pics.js).
//
// A scene at rest is a still of its end: that is what the small circles round the ring show. The
// circle in place gets `.is-live` (Wheel.jsx), which runs the scene's loop (loop.css, .sc*): every
// loop starts and ends on the still, so switching it on or off never jumps.
//   1 send     one product drops in; a frame and a scan line trace it
//   2 goal     a two-way switch tries "More eyeballs" and settles on "More sales"
//   3 make     the one picture multiplies into nine looks
//   4 check    three ticks in turn: AI, AI, then a person's (the orange one)
//   5 live     three pictures, three bars; one pulls ahead
//   6 again    the winner files onto the shelf; the loop arrow turns
// No figures on any of them: they show what happens, they do not report anything.

const pic = (i) => ({ backgroundImage: `var(--p${i})` });
const at = (left, top, width, height) => ({ left, top, width, height });

function Send() {
    return (
        <>
            <div className="sc-pic sc1-card" style={pic(8)} />
            <svg className="sc1-frame" viewBox="0 0 204 246" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 30V10a8 8 0 0 1 8-8h20M174 2h20a8 8 0 0 1 8 8v20M202 216v20a8 8 0 0 1-8 8h-20M30 244H10a8 8 0 0 1-8-8v-20" />
            </svg>
            <div className="sc1-scan" />
        </>
    );
}

function Goal() {
    return (
        <div className="sc2-box">
            <div className="sc2-pill"><i /></div>
            <p className="sc2-row sc2-a">More sales</p>
            <p className="sc2-row sc2-b">More eyeballs</p>
        </div>
    );
}

// the grid: the product in the middle, its eight other looks round it, in the order they appear
const GRID = [0, 1, 2, 3, 8, 5, 6, 7, 4];
const ORDER = [3, 0, 5, 1, null, 6, 2, 7, 4];
function Make() {
    return GRID.map((p, j) => {
        const style = { ...pic(p), ...at(83 + (j % 3) * 80, 56 + Math.floor(j / 3) * 98, 74, 92) };
        return j === 4
            ? <div key={j} className="sc-pic sc3-src" style={style} />
            : <div key={j} className="sc-pic sc3-tile" style={{ ...style, animationDelay: `${ORDER[j] * 70}ms` }} />;
    });
}

const Tick = () => (
    <svg viewBox="0 0 30 30" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path pathLength="1" d="M9 15.5l4.2 4.2L21.5 11" /></svg>
);
function Check() {
    return (
        <>
            <div className="sc4-back sc4-back2" />
            <div className="sc4-back" />
            <div className="sc-pic sc4-card" style={pic(4)}>
                <div className="sc-pic sc4-next sc4-n1" style={pic(0)} />
                <div className="sc-pic sc4-next sc4-n2" style={pic(2)} />
            </div>
            <p className="sc4-row sc4-r1">AI<span><Tick /></span></p>
            <p className="sc4-row sc4-r2">AI<span><Tick /></span></p>
            <p className="sc4-row sc4-r3">Person<span><Tick /></span></p>
        </>
    );
}

function Live() {
    return (
        <>
            <p className="sc5-live"><i />Live</p>
            <div className="sc5-bar sc5-b1" />
            <div className="sc5-bar sc5-b2" />
            <div className="sc5-bar sc5-b3" />
            <div className="sc-pic" style={{ ...pic(1), ...at(70, 236, 76, 95) }} />
            <div className="sc-pic" style={{ ...pic(5), ...at(162, 236, 76, 95) }} />
            <div className="sc-pic" style={{ ...pic(6), ...at(254, 236, 76, 95) }} />
        </>
    );
}

// the loop arrow: most of a circle round the middle, clockwise, with a head at its end
const ARROW = (() => {
    const r = 152, rad = (d) => (d * Math.PI) / 180, p = (a, k = r) => [200 + k * Math.cos(rad(a)), 200 + k * Math.sin(rad(a))];
    const [x0, y0] = p(-62), [x1, y1] = p(238);
    const t = [-Math.sin(rad(238)), Math.cos(rad(238))], n = [Math.cos(rad(238)), Math.sin(rad(238))];
    const head = [-1, 1].map((s) => [x1 - t[0] * 15 + s * n[0] * 11, y1 - t[1] * 15 + s * n[1] * 11]);
    const f = (v) => v.toFixed(1);
    return `M${f(x0)} ${f(y0)}A${r} ${r} 0 1 1 ${f(x1)} ${f(y1)}M${f(head[0][0])} ${f(head[0][1])}L${f(x1)} ${f(y1)}L${f(head[1][0])} ${f(head[1][1])}`;
})();
const SHELF = [[0, 146, 0], [0, 146, 2], [0, 146, 3], [0, 146, 6], [1, 212, 1], [1, 212, 7], [1, 212, 4]];
function Again() {
    return (
        <>
            <svg className="sc6-ring" viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d={ARROW} /></svg>
            <div className="sc6-shelf" style={{ top: 199 }} />
            <div className="sc6-shelf" style={{ top: 265 }} />
            {SHELF.map(([row, top, p], j) => (
                <div key={j} className="sc-pic sc6-kept" style={{ ...pic(p), ...at(111 + (row ? j - 4 : j) * 46, top, 40, 50) }} />
            ))}
            <div className="sc-pic sc6-win" style={{ ...pic(5), ...at(249, 212, 40, 50) }}><i /></div>
        </>
    );
}

const SCENES = [Send, Goal, Make, Check, Live, Again];

/** Stage i's scene, in its 400 x 400 box. `k` scales it where nothing else does (the still). */
export function Scene({ i, k }) {
    const Draw = SCENES[i];
    return <div className={`sc sc${i + 1}`} style={k ? { transform: `scale(${k})` } : undefined}><Draw /></div>;
}
