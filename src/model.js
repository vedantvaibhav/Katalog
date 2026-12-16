// The home page (v2, 16 Dec 2026): a page that scrolls. One screen of the words over the studio, a box
// that products from every aisle pass through (#hero, src/home/studio.js), then the sections on the
// white page, the band and the footer (index.html). Work, a case study and Say hi come up over it as
// sheets (src/pages.js).
//
// Retired and kept in the repo, like src/splat/ and src/stage.js: the rail of garments
// (src/wardrobe.js), the floating props (startProps in src/home/props.js) and the box of products
// with physics (src/home/hero3d.js).
import { startEggs } from './eggs/index.js';
import { Loader } from './loader.js';
import { Pages } from './pages.js';
import { startDrift } from './home/props.js';
import { startStudio } from './home/studio.js';
import { renderSections } from './home/sections.js';

startEggs();

// the loading screen and the pages come first, so the splash shows while the props arrive
const loader = new Loader(document.getElementById('loader'));
const pages = new Pages();
// the sections under the hero that are made from data (the brands, the work and journal cards). Now,
// before anything is awaited: the home's watcher in src/pages.js is already looking for their cards
renderSections(document.querySelector('.home-sheet'));
const base = import.meta.env.BASE_URL;

// The hero (src/home/studio.js): ready() resolves once the first product's still has arrived (2.5 s at
// most), pause(covered) stops it while a sheet covers the home. Plain DOM and video, so every browser
// gets it; with reduced motion it shows stills.
const props = startStudio({ box: document.querySelector('[data-studio]'), base });

// The loading screen is a splash, once a visit. After that (coming back from /loop, a reload) the
// home is simply there, and the products arrive under it.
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
pages.onChange = open => props.pause(open);
if (pages.current) props.pause(true);

window.demo = { props, pages, loader };
