// The home page (branch home-wardrobe, an experiment): the wardrobe, a rail of garments on ghost
// bodies, each a seamless loop rendered in Blender, that you scroll through sideways
// (src/wardrobe.js). The garments and their names are listed in
// public/wardrobe/wardrobe.json, written by the session folder's wardrobe/manifest.py. There is no
// caption on screen: the owner wanted the garments alone.
//
// The mannequin, its outfits and the 3D stage are gone from this branch (src/splat/ and
// src/stage.js are left in place, unused).
import { startEggs } from './eggs/index.js';
import { Loader } from './loader.js';
import { Pages } from './pages.js';
import { Wardrobe } from './wardrobe.js';

startEggs();

// the loading screen and the pages come first, so the count shows while the first garment arrives
const loader = new Loader(document.getElementById('loader'));
const pages = new Pages();
const base = import.meta.env.BASE_URL;

let looks;
try {
    const res = await fetch(`${base}wardrobe/wardrobe.json`);
    if (!res.ok) throw new Error(`wardrobe.json: ${res.status}`);
    looks = await res.json();
} catch (err) {
    loader.fail('The wardrobe could not be loaded. Check your connection and reload the page.');
    throw err;
}

const wardrobe = new Wardrobe(document.getElementById('rail'), looks, { base });
wardrobe.update(0);
// The loading screen is a splash, once a visit. After that (coming back from /loop, a reload) the
// home is simply there: the rail starts at once and the first garment's video arrives under its poster.
const splash = !document.documentElement.classList.contains('no-splash');
if (splash) {
    await wardrobe.ready(p => loader.set(0.95 * p));
    loader.set(1);
    wardrobe.start();
    await loader.leave();
    try { sessionStorage.setItem('ktlg-splash', '1'); } catch { /* private mode: the splash shows again */ }
} else {
    loader.skip();
    wardrobe.start();
    wardrobe.ready();
}
pages.onChange = open => wardrobe.pause(open);
if (pages.current) wardrobe.pause(true);

window.demo = { wardrobe, pages, loader };
