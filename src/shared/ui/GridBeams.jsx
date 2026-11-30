// GridBeams: a hairline grid on the night, with short pulses of ember light running along its
// lines. Children sit on top. Reduced motion: the grid alone.
import { useMemo } from 'react';
import { useReducedMotion } from 'framer-motion';

const CSS = `@keyframes ui-gb-x{from{left:-6rem}to{left:100%}}
@keyframes ui-gb-y{from{top:-6rem}to{top:100%}}
.ui-gb-x{animation:ui-gb-x var(--d) cubic-bezier(.65,0,.35,1) var(--dl) infinite}
.ui-gb-y{animation:ui-gb-y var(--d) cubic-bezier(.65,0,.35,1) var(--dl) infinite}`;

function rand(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function GridBeams({ cell = 48, beams = 8, className = '', children, seed = 7 }) {
    const reduced = useReducedMotion();
    const list = useMemo(() => {
        const r = rand(seed);
        return Array.from({ length: beams }, (_, i) => ({ axis: i % 2 ? 'y' : 'x', line: 1 + Math.floor(r() * 14), d: 4 + r() * 5, dl: -r() * 8 }));
    }, [beams, seed]);
    const lines = `linear-gradient(rgba(246,239,230,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(246,239,230,.08) 1px, transparent 1px)`;
    return (
        <div className={`relative isolate overflow-hidden bg-night ${className}`}>
            <style>{CSS}</style>
            <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: lines, backgroundSize: `${cell}px ${cell}px`, maskImage: 'radial-gradient(ellipse at 50% 60%, #000 30%, transparent 80%)', WebkitMaskImage: 'radial-gradient(ellipse at 50% 60%, #000 30%, transparent 80%)' }} />
            {!reduced && list.map((b, i) => (
                <span key={i} aria-hidden="true" className={`absolute -z-10 ${b.axis === 'x' ? 'ui-gb-x h-px w-24' : 'ui-gb-y h-24 w-px'}`}
                    style={{
                        [b.axis === 'x' ? 'top' : 'left']: b.line * cell,
                        background: `linear-gradient(${b.axis === 'x' ? '90deg' : '180deg'}, transparent, #ff5b0f, #ffd2b0)`,
                        boxShadow: '0 0 12px 1px rgba(255,91,15,.6)',
                        '--d': `${b.d}s`, '--dl': `${b.dl}s`
                    }} />
            ))}
            {children}
        </div>
    );
}
export default GridBeams;
