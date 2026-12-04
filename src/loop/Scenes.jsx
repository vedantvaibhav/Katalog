// The wheel's six stages, each shown rather than illustrated with a photo (the owner, 2 Dec 2026:
// "instead of just using six random images, have it showcase what we're telling there in some sort
// of an animation"). A scene is a small drawing in a 400 x 400 box, scaled to its circle by the
// wheel (transform: scale, so nothing inside is laid out again as the circle grows): soft fill,
// white, ink, and orange once. Its pictures are the nine looks of the one product (pics.js) and the
// sixteen variations of it (public/work/variations/). Since 5 Dec 2026 the drawing is our dot grid,
// not thin lines (the owner: the simple lines for the scan "don't look good at all"): a faint field
// of dots behind every scene, the scan a band of orange dots reading down the picture, the bars
// columns of dots, the loop a ring of dots, the shelves dotted rows.
//
// A scene at rest is a still of its end: that is what the small circles round the ring show. The
// circle in place gets `.is-live` (Wheel.jsx), which runs the scene's loop (loop.css, .sc*): every
// loop starts and ends on the still, so switching it on or off never jumps.
//   1 send     one product drops in; a band of orange dots reads down it
//   2 goal     a two-way switch tries "More eyeballs" and settles on "More sales"
//   3 make     the one picture multiplies into nine looks
//   4 check    three ticks in turn: AI, AI, then a person's (the orange one)
//   5 live     three pictures, three columns of dots; one pulls ahead
//   6 again    the winner files onto the dotted shelf; the ring of dots turns
// No figures on any of them: they show what happens, they do not report anything.

const pic = (i) => ({ backgroundImage: `var(--p${i})` });
/** One of the sixteen variations of the product (public/work/variations/v01–v16.jpg). */
const vpic = (n) => ({ backgroundImage: `url(/work/variations/v${String(n).padStart(2, '0')}.jpg)` });

// the field of dots behind every scene, as the band's: faint grey squares, a few lit in colour
const LIT = { 17: '#ff5b0f', 40: '#f472d0', 58: '#2584eb', 91: '#8cdc6e', 120: '#a855be', 151: '#ff5b0f', 176: '#141414' };
function Field() {
    const cells = [];
    for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) {
        const k = j * 14 + i, c = LIT[k];
        cells.push(<rect key={k} x={i * 28 + 11} y={j * 28 + 11} width="6" height="6" rx="1.7" fill={c || 'rgba(20,20,20,.09)'} />);
    }
    return <svg className="sc-field" viewBox="0 0 400 400" aria-hidden="true">{cells}</svg>;
}
const at = (left, top, width, height) => ({ left, top, width, height });

function Send() {
    return (
        <>
            <Field />
            <div className="sc-pic sc1-card" style={pic(8)} />
            <div className="sc1-read" />
        </>
    );
}

function Goal() {
    return (
        <>
        <Field />
        <div className="sc2-box">
            <div className="sc2-pill"><i /></div>
            <p className="sc2-row sc2-a">More sales</p>
            <p className="sc2-row sc2-b">More eyeballs</p>
        </div>
        </>
    );
}

// the grid: the product in the middle, its eight other looks round it, in the order they appear
const GRID = [0, 1, 2, 3, 8, 5, 6, 7, 4];
const ORDER = [3, 0, 5, 1, null, 6, 2, 7, 4];
// the eight round it are variations of it, each a setting of its own
const MAKE_VARS = [1, 6, 4, 10, null, 13, 12, 2, 15];
function Make() {
    return [<Field key="f" />, ...GRID.map((p, j) => {
        const box = at(83 + (j % 3) * 80, 56 + Math.floor(j / 3) * 98, 74, 92);
        return j === 4
            ? <div key={j} className="sc-pic sc3-src" style={{ ...pic(p), ...box }} />
            : <div key={j} className="sc-pic sc3-tile" style={{ ...vpic(MAKE_VARS[j]), ...box, animationDelay: `${ORDER[j] * 70}ms` }} />;
    })];
}

const Tick = () => (
    <svg viewBox="0 0 30 30" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path pathLength="1" d="M9 15.5l4.2 4.2L21.5 11" /></svg>
);
function Check() {
    return (
        <>
            <Field />
            <div className="sc4-back sc4-back2" />
            <div className="sc4-back" />
            <div className="sc-pic sc4-card" style={vpic(11)}>
                <div className="sc-pic sc4-next sc4-n1" style={vpic(6)} />
                <div className="sc-pic sc4-next sc4-n2" style={vpic(10)} />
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
            <Field />
            <p className="sc5-live"><i />Live</p>
            <div className="sc5-bar sc5-b1" />
            <div className="sc5-bar sc5-b2" />
            <div className="sc5-bar sc5-b3" />
            <div className="sc-pic" style={{ ...vpic(4), ...at(70, 236, 76, 95) }} />
            <div className="sc-pic" style={{ ...vpic(1), ...at(162, 236, 76, 95) }} />
            <div className="sc-pic" style={{ ...vpic(12), ...at(254, 236, 76, 95) }} />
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
const SHELF = [[0, 146, 2], [0, 146, 9], [0, 146, 13], [0, 146, 16], [1, 212, 10], [1, 212, 6], [1, 212, 14]];
function Again() {
    return (
        <>
            <Field />
            <svg className="sc6-ring" viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"><path d={ARROW} strokeDasharray="0 17" /></svg>
            <div className="sc6-shelf" style={{ top: 199 }} />
            <div className="sc6-shelf" style={{ top: 265 }} />
            {SHELF.map(([row, top, p], j) => (
                <div key={j} className="sc-pic sc6-kept" style={{ ...vpic(p), ...at(111 + (row ? j - 4 : j) * 46, top, 40, 50) }} />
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
