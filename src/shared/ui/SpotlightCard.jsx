// SpotlightCard: a hairline cell with a soft ember glow that follows the pointer, and a brighter
// stretch of the hairline nearest to it. Square corners, no shadow.
import { useRef } from 'react';

export function SpotlightCard({ children, as: Tag = 'div', className = '', color = '255,91,15', size = 420, ...rest }) {
    const ref = useRef(null);
    const move = (e) => {
        const el = ref.current; if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--sx', `${e.clientX - r.left}px`);
        el.style.setProperty('--sy', `${e.clientY - r.top}px`);
    };
    const glow = `radial-gradient(${size}px circle at var(--sx,50%) var(--sy,-30%), rgba(${color},.16), transparent 60%)`;
    const edge = `radial-gradient(${size * 0.6}px circle at var(--sx,50%) var(--sy,-30%), rgba(${color},.9), transparent 60%)`;
    return (
        <Tag ref={ref} onPointerMove={move} className={`group relative isolate overflow-hidden border border-line-dark bg-night-2/60 ${className}`} {...rest}>
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 ease-ease group-hover:opacity-100" style={{ background: glow }} />
            <span aria-hidden="true" className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-500 ease-ease group-hover:opacity-100"
                style={{ background: edge, padding: 1, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)' }} />
            {children}
        </Tag>
    );
}
export default SpotlightCard;
