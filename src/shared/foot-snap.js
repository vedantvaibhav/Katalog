// The footer snaps (the owner, 2 Dec 2026): the footer waits under the page and is revealed as you
// reach the end; once the scrolling stops anywhere in that last stretch, the page settles either
// all the way (the whole footer showing) or back to where the footer is hidden, whichever is
// nearer. Works on the home's page sheet (a scrolling element) and on the React pages (the window,
// with or without Lenis). Plain DOM.
//
// Not on touch screens (2 Dec 2026, the mobile audit): a finger resting mid-drag stops the scroll
// events just as the end of a gesture does, so the snap would pull the page from under the finger,
// and it would fight the browser's own momentum and its collapsing address bar. With a mouse or
// trackpad it stays.

/**
 * @param {HTMLElement | Window} scroller - What scrolls: the page sheet's .scroller, or window.
 * @param {() => HTMLElement | null} footer - Finds the footer (it may be added later).
 */
export function footSnap(scroller, footer) {
    if (matchMedia('(hover: none) and (pointer: coarse)').matches) return;
    const isWin = scroller === window;
    const top = () => (isWin ? window.scrollY : scroller.scrollTop);
    const max = () => (isWin ? document.documentElement.scrollHeight - innerHeight : scroller.scrollHeight - scroller.clientHeight);
    const go = (y) => {
        if (isWin && window.__lenis) window.__lenis.scrollTo(y, { duration: 0.6 });
        else (isWin ? window : scroller).scrollTo({ top: y, behavior: 'smooth' });
    };
    let timer = 0, snapping = false;
    const settle = () => {
        const foot = footer();
        if (!foot) return;
        const end = max();
        const start = end - foot.offsetHeight;     // where the footer is just hidden
        const y = top();
        if (y <= start + 2 || y >= end - 2) { snapping = false; return; }
        snapping = true;
        go(y - start > (end - start) * 0.35 ? end : start);
    };
    const onScroll = () => {
        clearTimeout(timer);
        // wait for the gesture (and any glide) to finish before settling
        timer = setTimeout(() => { if (!snapping) settle(); else snapping = false; }, 160);
    };
    (isWin ? window : scroller).addEventListener('scroll', onScroll, { passive: true });
}
