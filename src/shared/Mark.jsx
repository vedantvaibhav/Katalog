// The C mark (public/brand/ctrl-mark.svg), drawn after the owner's K (katalog-mark.svg, 11 Dec 2026):
// the C's round bowl, the K's scooped arm curve as its mouth, and the K's thin curved white slit.
export const MARK_PATH = 'M282 0H564C524 140 430 226 306 250V314C430 338 524 424 564 564H282C126 564 0 438 0 282S126 0 282 0Z M262 0C132 16 66 140 66 282C66 424 132 548 262 564H308C170 546 112 418 112 282C112 146 170 18 308 0Z';
export function Mark({ className = '', title }) {
    return (
        <svg viewBox="0 0 564 564" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
            <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} />
        </svg>
    );
}
