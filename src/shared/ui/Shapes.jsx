// The brand's five shapes, as SVG in currentColor: Burst, Ring, HalfMoon, Wave, Flower.
// Each takes size and className; `spin` turns it slowly (off under reduced motion).
const CSS = `@keyframes ui-spin{to{transform:rotate(1turn)}}.ui-spin{animation:ui-spin var(--ui-spin,24s) linear infinite;transform-origin:50% 50%}
@media (prefers-reduced-motion:reduce){.ui-spin{animation:none}}`;

function Svg({ size = 120, className = '', spin, title, children }) {
    return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={`${spin ? 'ui-spin' : ''} ${className}`} style={spin ? { '--ui-spin': `${typeof spin === 'number' ? spin : 24}s` } : undefined} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
            {spin && <style>{CSS}</style>}
            {children}
        </svg>
    );
}

export function Burst({ points = 16, inner = 0.62, ...p }) {
    const d = Array.from({ length: points * 2 }, (_, i) => {
        const r = i % 2 ? 50 * inner : 50, a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        return `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
    }).join('') + 'Z';
    return <Svg {...p}><path d={d} fill="currentColor" /></Svg>;
}
export function Ring({ rings = 4, ...p }) {
    return <Svg {...p}>{Array.from({ length: rings }, (_, i) => <circle key={i} cx="50" cy="50" r={49 - i * (44 / rings)} fill="none" stroke="currentColor" strokeWidth="1.2" />)}</Svg>;
}
export function HalfMoon(p) {
    return <Svg {...p}><path d="M50 2a48 48 0 1 0 0 96a34 48 0 1 1 0-96Z" fill="currentColor" /></Svg>;
}
export function Wave({ waves = 3, lines = 5, ...p }) {
    return (
        <Svg {...p}>
            {Array.from({ length: lines }, (_, l) => {
                const y = 20 + l * (60 / (lines - 1));
                let d = `M0 ${y}`;
                for (let i = 0; i <= 100; i += 2) d += ` L${i} ${(y + Math.sin((i / 100) * Math.PI * 2 * waves) * 7).toFixed(2)}`;
                return <path key={l} d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />;
            })}
        </Svg>
    );
}
export function Flower({ petals = 8, ...p }) {
    return (
        <Svg {...p}>
            {Array.from({ length: petals }, (_, i) => {
                const a = (i / petals) * Math.PI * 2;
                return <circle key={i} cx={50 + 26 * Math.cos(a)} cy={50 + 26 * Math.sin(a)} r="22" fill="currentColor" />;
            })}
        </Svg>
    );
}
