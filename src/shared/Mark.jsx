import { useId } from 'react';

// The K mark (public/brand/ktlg-mark.svg; the owner's K, katalog-mark.svg): the name is KTLG again
// (16 Dec 2026). The C that stood in for ctrl is public/brand/ctrl-mark.svg, kept, unused.
export const MARK_PATH = 'M371.46,306.69c44.23,15.85,83.45,40,115.27,73.84,44.91,47.76,70.01,110.18,75.98,175.08.29,3.11.95,5.44-.71,8.35l-210.92-.03-3.07-28.19c-24.86-161.08-130.05-254.16-291.47-267.52l-41.28-1.79.22,30.91c54.6,6.83,107.85,20.15,154.02,50.68,68.99,45.62,99.33,118.5,100.94,199.92.78,5.52.87,10.5-.03,16.01L0,563.82V.03s211.05.02,211.05.02v268.19c17.83.98,33.5-7.8,43.86-21.92,22.95-31.32,25.91-83.51,27.42-122.56.81-20.83.25-40.73-.06-61.58l-.93-61.68,12.34-.5,269.46.06c-1.99,38.75-11.41,74.99-27.11,109.7-15.16,33.5-36.94,63.01-63.51,88.03l-22.31,18.04c-28.85,21.14-60.68,36.11-95,46.77-30.07,9.35-60.25,15.22-91.62,17.32l-22.42,1.5c3.29,1.1,6.52,1.19,10.28,1.58l39.2,4.1c27.84,2.91,53.93,9.94,80.81,19.57Z';
/** The top bar's K is a gradient, lime into green (the owner, 16 Dec 2026: the flat green was too
 * harsh); elsewhere (`gradient` false) it takes the text colour. */
export function Mark({ className = '', title, gradient = false }) {
    const id = useId();
    return (
        <svg viewBox="0 0 564 564" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
            {gradient && <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c8f25a" /><stop offset="0.55" stopColor="#4fd36b" /><stop offset="1" stopColor="#169c4a" /></linearGradient></defs>}
            <path fill={gradient ? `url(#${id})` : 'currentColor'} d={MARK_PATH} />
        </svg>
    );
}
