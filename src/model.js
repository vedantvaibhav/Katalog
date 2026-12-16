// The home page (v2, 16 Dec 2026): a page that scrolls. One screen of the studio with the big line,
// the button and the products floating round them (#hero), then the sections on the grey page, the
// band and the footer (index.html). Work, a case study and Say hi come up over it as sheets
// (src/pages.js).
//
// The rail of garments that stepped on every scroll (src/wardrobe.js) is retired, kept in the repo
// like src/splat/ and src/stage.js. Its list of products, public/wardrobe/products.json, now feeds
// the hero's props.
import { startEggs } from './eggs/index.js';
import { Loader } from './loader.js';
import { Pages } from './pages.js';
import { startProps, startDrift } from './home/props.js';
import { webglOK } from './home/webgl.js';
import { startNight } from './home/night.js';
import { renderSections } from './home/sections.js';

startEggs();

// the loading screen and the pages come first, so the splash shows while the props arrive
const loader = new Loader(document.getElementById('loader'));
const pages = new Pages();
// the sections under the hero that are made from data (the brands, the work and journal cards). Now,
// before anything is awaited: the home's watcher in src/pages.js is already looking for their cards
renderSections(document.querySelector('.home-sheet'));
const base = import.meta.env.BASE_URL;

let looks;
try {
    // v2 (16 Dec 2026): sixteen products from every aisle, stills cut from one Sloosh sheet
    // (gen/sheets/products-v2-sheet.jpg); the garments' list is wardrobe.json, kept
    const res = await fetch(`${base}wardrobe/products.json`);
    if (!res.ok) throw new Error(`products.json: ${res.status}`);
    looks = await res.json();
} catch (err) {
    loader.fail('The products could not be loaded. Check your connection and reload the page.');
    throw err;
}

// The hero's floating props, made from `looks` (src/home/props.js): ready(onProgress) resolves once
// their posters have arrived (or 3.5s at most), pause(covered) stops them while a sheet covers the home.
// With WebGL and motion, the hero is a real-time 3D scene you can play with (src/home/hero3d.js,
// after lusion.co, 16 Dec 2026); without, the rendered loops float as before.
const heroEl = document.getElementById('hero');
const play = !matchMedia('(prefers-reduced-motion: reduce)').matches && webglOK();
// The 3D hero (three.js, Rapier and the models: about 1 MB) loads in the background: nothing on the
// page waits for it, and the splash waits 2.5s at most.
let hero3d = null, coveredNow = false;
const heroP = play
    ? import('./home/hero3d.js')
        .then((m) => m.startHero3D({ hero: heroEl, base }))
        .then((h) => { hero3d = h; h.pause(coveredNow); return h; })
        .catch((err) => { console.error(err); return null; })
    : null;
const props = play
    ? {
        ready: (onProgress) => Promise.race([heroP.then((h) => h?.ready(onProgress)), new Promise((r) => setTimeout(r, 2500))]),
        pause: (c) => { coveredNow = !!c; hero3d?.pause(c); },
    }
    : startProps({ hero: heroEl, looks, base });

// The loading screen is a splash, once a visit. After that (coming back from /loop, a reload) the
// home is simply there, and the props arrive under it.
const splash = !document.documentElement.classList.contains('no-splash');
if (splash) {
    await props.ready(p => loader.set(0.95 * p));
    loader.set(1);
    await loader.leave();
    try { sessionStorage.setItem('ktlg-splash', '1'); } catch { /* private mode: the splash shows again */ }
} else {
    loader.skip();
    props.ready();
}
startDrift(document.querySelector('.home-sheet'));
startNight(document.querySelector('[data-night]'));
pages.onChange = open => props.pause(open);
if (pages.current) props.pause(true);

window.demo = { props, pages, loader };
