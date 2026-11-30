// Night shoot: the page dims and a soft spotlight follows the pointer or finger.
// On: the Konami code, seven taps on the footer's "@", the palette, ktlg.night(). Off: the same, or Esc.
// The layer never takes a pointer, so scrolling, inputs and the 3D drag all work under it.
import { css, el, toast, reduced, Z, pushLayer } from './util.js';

const CSS = `
.egg-night{position:fixed;inset:0;z-index:${Z.night};pointer-events:none;opacity:0;transition:opacity .7s ease;
  --egg-x:50vw;--egg-y:45vh;--egg-r:min(34vmax,300px);
  background:radial-gradient(circle var(--egg-r) at var(--egg-x) var(--egg-y),rgba(255,180,120,.07) 0,rgba(11,4,3,.25) 38%,rgba(5,2,1,.86) 100%)}
.egg-night.egg-in{opacity:1}
.egg-night::after{content:"";position:absolute;inset:0;background:radial-gradient(circle calc(var(--egg-r)*.5) at var(--egg-x) var(--egg-y),rgba(255,91,15,.10),transparent 70%);mix-blend-mode:screen}
@media (prefers-reduced-motion: reduce){.egg-night{transition:opacity .2s linear}}
`;

let layer = null, off = null, unlayer = null;

export function isNight() { return Boolean(layer); }

export function toggleNight() {
    if (layer) return stopNight();
    css('night', CSS);
    layer = el('div', 'egg-night', { 'aria-hidden': 'true' });
    document.body.appendChild(layer);
    requestAnimationFrame(() => layer && layer.classList.add('egg-in'));

    let tx = innerWidth / 2, ty = innerHeight * 0.45, x = tx, y = ty, raf = 0;
    const smooth = !reduced();
    const paint = () => {
        raf = 0;
        if (!layer) return;
        if (smooth) { x += (tx - x) * 0.18; y += (ty - y) * 0.18; } else { x = tx; y = ty; }
        layer.style.setProperty('--egg-x', `${x.toFixed(1)}px`);
        layer.style.setProperty('--egg-y', `${y.toFixed(1)}px`);
        if (smooth && (Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5)) raf = requestAnimationFrame(paint);
    };
    const move = (e) => {
        const p = e.touches ? e.touches[0] : e;
        if (!p) return;
        tx = p.clientX; ty = p.clientY;
        if (!raf) raf = requestAnimationFrame(paint);
    };
    addEventListener('pointermove', move, { passive: true });
    addEventListener('touchmove', move, { passive: true });
    addEventListener('touchstart', move, { passive: true });
    paint();
    off = () => {
        removeEventListener('pointermove', move);
        removeEventListener('touchmove', move);
        removeEventListener('touchstart', move);
        cancelAnimationFrame(raf);
    };
    unlayer = pushLayer(stopNight);
    toast('<b>Night shoot.</b> Lights are yours.', 2800);
    return true;
}

export function stopNight() {
    if (!layer) return false;
    off?.(); unlayer?.();
    const l = layer;
    layer = null;
    l.classList.remove('egg-in');
    setTimeout(() => l.remove(), 720);
    toast('Lights up.', 1600);
    return false;
}
