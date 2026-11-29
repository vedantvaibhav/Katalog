// A small line glyph for each emotion a post is filed under. Drawn on a 24 grid, one stroke weight.
const PATHS = {
    Joy: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
    Trust: <><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></>,
    Desire: <path d="M12 21c-4 0-6.5-2.7-6.5-6.3 0-3.6 2.8-5.4 3.6-9.2 1.9 1.4 2.4 3.2 2.4 4.6 1-.9 1.7-2.3 1.8-3.8 2.6 2 4.2 4.9 4.2 8.4 0 3.6-2.5 6.3-5.5 6.3Z" />,
    Calm: <path d="M3 9c3-2.2 6-2.2 9 0s6 2.2 9 0M3 15c3-2.2 6-2.2 9 0s6 2.2 9 0" />,
    Wonder: <path d="M12 2.5c.7 5.2 4.3 8.8 9.5 9.5-5.2.7-8.8 4.3-9.5 9.5-.7-5.2-4.3-8.8-9.5-9.5 5.2-.7 8.8-4.3 9.5-9.5Z" />,
    Belonging: <><circle cx="12" cy="4.5" r="1.8" /><circle cx="18.5" cy="8.3" r="1.8" /><circle cx="18.5" cy="15.7" r="1.8" /><circle cx="12" cy="19.5" r="1.8" /><circle cx="5.5" cy="15.7" r="1.8" /><circle cx="5.5" cy="8.3" r="1.8" /><circle cx="12" cy="12" r="1.8" /></>,
    Anticipation: <><path d="M2.5 17h19" /><path d="M6 17a6 6 0 0 1 12 0" /><path d="M12 4v4M5.5 6.5l1.8 1.8M18.5 6.5l-1.8 1.8" /></>,
    Surprise: <><path d="M12 3v11" /><circle cx="12" cy="19.5" r="1.3" fill="currentColor" stroke="none" /><path d="M6 5.5l2 2.5M18 5.5l-2 2.5" /></>
};

export function Glyph({ emotion, className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {PATHS[emotion] || PATHS.Wonder}
        </svg>
    );
}

// The emotion as a small badge: glyph and name, orange on a hairline.
export function EmotionBadge({ emotion, className = '' }) {
    return (
        <span className={`inline-flex items-center gap-2 border border-orange/40 px-2.5 py-1 text-[12px] font-medium uppercase tracking-[.14em] text-orange ${className}`}>
            <Glyph emotion={emotion} className="h-3.5 w-3.5" />{emotion}
        </span>
    );
}

// For a post with no cover: a glow of the studio gradient with the emotion's glyph, large.
export function EmberArt({ emotion, className = '' }) {
    return (
        <div className={`j-ember relative overflow-hidden ${className}`} aria-hidden="true">
            <div className="absolute inset-0 flex items-center justify-center text-orange/80">
                <Glyph emotion={emotion} className="h-1/3 w-1/3 drop-shadow-[0_0_24px_rgba(255,91,15,.55)]" />
            </div>
        </div>
    );
}
