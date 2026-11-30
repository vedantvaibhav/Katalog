// Marquee: an endless row that drifts sideways and pauses under the pointer (or focus).
// Children are drawn twice so the loop has no seam. Edges fade into the night.
const CSS = `@keyframes ui-marquee{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
.ui-mq-track{display:flex;width:max-content;animation:ui-marquee var(--ui-mq,40s) linear infinite}
.ui-mq[data-dir=right] .ui-mq-track{animation-direction:reverse}
.ui-mq[data-pause=true]:hover .ui-mq-track,.ui-mq[data-pause=true]:focus-within .ui-mq-track{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.ui-mq-track{animation:none}}`;

export function Marquee({ children, speed = 40, direction = 'left', pauseOnHover = true, fade = true, className = '', label }) {
    const mask = fade ? 'linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)' : undefined;
    return (
        <div className={`ui-mq overflow-hidden ${className}`} data-dir={direction} data-pause={pauseOnHover} style={{ '--ui-mq': `${speed}s`, maskImage: mask, WebkitMaskImage: mask }} role={label ? 'region' : undefined} aria-label={label}>
            <style>{CSS}</style>
            <div className="ui-mq-track">
                <div className="flex shrink-0">{children}</div>
                <div className="flex shrink-0" aria-hidden="true">{children}</div>
            </div>
        </div>
    );
}
export default Marquee;
