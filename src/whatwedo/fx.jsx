// The page's small effects, kept here so /how-it-works does not lean on /loop's code: smooth scroll
// (Lenis, as on /loop), and landing on a part of the page by id (the "#warehouse" address, also
// where /warehouse forwards to).
import { useEffect } from 'react';
import { useReducedMotion } from 'framer-motion';

export function useLenis() {
    const reduce = useReducedMotion();
    useEffect(() => {
        if (reduce) return;
        let lenis, raf, dead = false;
        import('lenis').then(({ default: Lenis }) => {
            if (dead) return;
            // Lenis starts from wherever the page already is (a jump to #warehouse included)
            lenis = new Lenis({ duration: 0.9, smoothWheel: true, easing: (t) => 1 - Math.pow(1 - t, 4) });
            window.__lenis = lenis;
            const tick = (t) => { lenis.raf(t); raf = requestAnimationFrame(tick); };
            raf = requestAnimationFrame(tick);
        });
        return () => { dead = true; cancelAnimationFrame(raf); lenis?.destroy(); window.__lenis = null; };
    }, [reduce]);
}

const topOf = (el) => el.getBoundingClientRect().top + window.scrollY;

// Scroll to an element by id: glide (Lenis if it is running) or jump.
function scrollToId(id, { immediate = false } = {}) {
    const el = document.getElementById(id);
    if (!el) return;
    const top = topOf(el);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.__lenis) window.__lenis.scrollTo(top, immediate || reduce ? { immediate: true, force: true } : { duration: 1.1, force: true });
    else window.scrollTo({ top, behavior: immediate || reduce ? 'auto' : 'smooth' });
}

// Land on the part the address names (#warehouse) once the page has rendered, and stay on it while
// the fonts and pictures above it settle, unless the visitor scrolls first. Also follows later
// changes of the hash.
export function useHashLanding(ids) {
    useEffect(() => {
        const wanted = () => {
            const id = decodeURIComponent(location.hash.slice(1));
            return ids.includes(id) ? id : null;
        };
        let holding = !!wanted();
        if (holding && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
        const land = () => { const id = wanted(); if (holding && id) scrollToId(id, { immediate: true }); };
        const stop = () => { holding = false; };
        const opts = { passive: true, once: true };
        addEventListener('wheel', stop, opts);
        addEventListener('touchstart', stop, opts);
        addEventListener('keydown', stop, opts);
        const r1 = requestAnimationFrame(() => requestAnimationFrame(land));
        document.fonts?.ready.then(land);
        addEventListener('load', land);
        const t = setTimeout(() => { land(); holding = false; }, 1200);
        const onHash = () => { const id = wanted(); if (id) scrollToId(id); };
        addEventListener('hashchange', onHash);
        return () => {
            cancelAnimationFrame(r1); clearTimeout(t);
            removeEventListener('wheel', stop); removeEventListener('touchstart', stop); removeEventListener('keydown', stop);
            removeEventListener('load', land); removeEventListener('hashchange', onHash);
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
