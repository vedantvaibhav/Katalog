// BorderBeam: a light that travels round the border of its parent. Put it inside any element
// with position: relative. Reduced motion: a still, faint hairline glow.
const CSS = `@keyframes ui-beam{to{transform:translate(-50%,-50%) rotate(1turn)}}
.ui-beam-spin{position:absolute;left:50%;top:50%;width:300%;aspect-ratio:1;transform:translate(-50%,-50%);animation:ui-beam var(--ui-beam,6s) linear infinite;animation-delay:var(--ui-beam-delay,0s)}
@media (prefers-reduced-motion:reduce){.ui-beam-spin{animation:none;opacity:.5}}`;

export function BorderBeam({ duration = 6, delay = 0, width = 1, color = '#ff5b0f', glow = '#ffd2b0', className = '' }) {
    return (
        <span aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
            style={{ padding: width, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)' }}>
            <style>{CSS}</style>
            <span className="ui-beam-spin" style={{ '--ui-beam': `${duration}s`, '--ui-beam-delay': `${-delay}s`, background: `conic-gradient(from 0deg, transparent 0 78%, ${color} 92%, ${glow} 97%, transparent 100%)` }} />
        </span>
    );
}
export default BorderBeam;
