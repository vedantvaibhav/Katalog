// OrbitRing: things circling a core on hairline rings, staying upright as they go. Pass rings as
// arrays of items: [[a, b, c], [d, e]]. Reduced motion: the same layout, still.
const CSS = `@keyframes ui-orbit{to{transform:rotate(1turn)}}@keyframes ui-orbit-r{to{transform:translate(-50%,-50%) rotate(-1turn)}}
.ui-orbit{animation:ui-orbit var(--d) linear infinite;animation-direction:var(--dir)}
.ui-orbit-item{transform:translate(-50%,-50%);animation:ui-orbit-r var(--d) linear infinite;animation-direction:var(--dir)}
@media (prefers-reduced-motion:reduce){.ui-orbit,.ui-orbit-item{animation:none}}`;

export function OrbitRing({ core, rings = [], size = 320, duration = 40, className = '' }) {
    return (
        <div className={`relative mx-auto aspect-square w-full ${className}`} style={{ maxWidth: size }}>
            <style>{CSS}</style>
            {rings.map((items, ri) => {
                const pct = 100 * (ri + 1.6) / (rings.length + 1.6);
                const d = duration * (1 + ri * 0.6);
                const dir = ri % 2 ? 'reverse' : 'normal';
                return (
                    <div key={ri} className="ui-orbit absolute rounded-full border border-line-dark" style={{ width: `${pct}%`, height: `${pct}%`, left: `${(100 - pct) / 2}%`, top: `${(100 - pct) / 2}%`, '--d': `${d}s`, '--dir': dir }}>
                        {items.map((item, i) => {
                            const a = (i / items.length) * Math.PI * 2 + ri;
                            return (
                                <div key={i} className="ui-orbit-item absolute" style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%`, '--d': `${d}s`, '--dir': dir }}>{item}</div>
                            );
                        })}
                    </div>
                );
            })}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">{core}</div>
        </div>
    );
}
export default OrbitRing;
