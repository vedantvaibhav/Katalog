// ShimmerText: a slow band of ember light sweeps across the letters. Reduced motion: still text.
const CSS = `@keyframes ui-shimmer{0%{background-position:150% 0}100%{background-position:-50% 0}}
.ui-shimmer{background-image:linear-gradient(100deg,var(--ui-base,#f6efe6) 0%,var(--ui-base,#f6efe6) 38%,var(--ui-glow,#ff8a3d) 48%,#fff4e8 50%,var(--ui-glow,#ff8a3d) 52%,var(--ui-base,#f6efe6) 62%,var(--ui-base,#f6efe6) 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ui-shimmer var(--ui-dur,3.2s) cubic-bezier(.65,0,.35,1) infinite}
@media (prefers-reduced-motion:reduce){.ui-shimmer{animation:none;background:none;color:var(--ui-base,#f6efe6)}}`;

export function ShimmerText({ children, as: Tag = 'span', className = '', duration = 3.2, base = '#f6efe6', glow = '#ff8a3d' }) {
    return (
        <>
            <style>{CSS}</style>
            <Tag className={`ui-shimmer ${className}`} style={{ '--ui-dur': `${duration}s`, '--ui-base': base, '--ui-glow': glow }}>{children}</Tag>
        </>
    );
}
export default ShimmerText;
