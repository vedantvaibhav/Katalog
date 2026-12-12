// The nine looks of the one product (public/work/catalog.jpg, a 3x3 sheet), cut once into small 4:5
// pictures for the wheel's scenes (Scenes.jsx). A scene is redrawn at a new size on every frame of a
// glide, and scaling the whole 2232 x 3999 sheet for each of its tiles is slow; nine pictures of
// about 700 x 870 are not. They are handed to CSS as --p0 … --p8 (object URLs), so a tile is just
// `background-image: var(--p3)`. Until they are cut a tile shows its soft fill. Two more, --p9 and
// --p10, are whole cells (the photo as the brand shot it, not a 4:5 window): Send's product and
// Make's source.
import { useEffect, useMemo, useState } from 'react';
import { IMG, crop } from './data.js';

/** The window on each cell: a little inside it (the sheet has white gutters), at a height that suits the look. */
const DY = [0.42, 0.42, 0.42, 0.42, 0.4, 0.4, 0.42, 0.46, 0.42];
const LOOKS = DY.map((dy, i) => crop('catalog', (i % 3 + 0.5) / 3, (Math.floor(i / 3) + dy) / 3, 0.31));
/** A whole cell of the sheet, inset past its white gutters; drawn at most `max` px wide (they show small). */
const IN = 0.011;
const cell = (i, max) => ({ x: (i % 3) / 3 + IN, y: Math.floor(i / 3) / 3 + IN, w: 1 / 3 - 2 * IN, h: 1 / 3 - 2 * IN, max });
/** --p9: the full-length look (bottom middle); --p10: the front portrait (middle right). */
const WINDOWS = [...LOOKS, cell(7, 480), cell(5, 360)];

let cutting = null;
/** Every window as an object URL (or null if the sheet will not load). */
function cutAll() {
    if (!cutting) {
        cutting = new Promise((res) => {
            const im = new Image();
            im.onerror = () => res(null);
            im.onload = () => {
                Promise.all(WINDOWS.map((c) => new Promise((done) => {
                    const sw = c.w * im.naturalWidth, sh = c.h * im.naturalHeight, k = Math.min(1, (c.max || sw) / sw);
                    const cv = document.createElement('canvas');
                    cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
                    cv.getContext('2d').drawImage(im, c.x * im.naturalWidth, c.y * im.naturalHeight, sw, sh, 0, 0, cv.width, cv.height);
                    cv.toBlob((b) => done(b ? URL.createObjectURL(b) : null), 'image/jpeg', 0.9);
                }))).then((urls) => res(urls.every(Boolean) ? urls : null));
            };
            im.src = IMG.catalog.src;
        });
    }
    return cutting;
}
/** The nine looks as object URLs (or null). The audit's "One product, nine looks" sample uses them too. */
export const cut = () => cutAll().then((u) => u && u.slice(0, LOOKS.length));

/** The nine looks' addresses themselves (null until they are cut), for an <img>: the board's big pictures. */
export function useLooks() {
    const [urls, setUrls] = useState(null);
    useEffect(() => {
        let dead = false;
        cut().then((u) => { if (!dead && u) setUrls(u); });
        return () => { dead = true; };
    }, []);
    return urls;
}

/** The style that carries the pictures (--p0 … --p10) to everything under it; empty until they are cut. */
export function usePics() {
    const [urls, setUrls] = useState(null);
    useEffect(() => {
        let dead = false;
        cutAll().then((u) => { if (!dead && u) setUrls(u); });
        return () => { dead = true; };
    }, []);
    return useMemo(() => (urls ? Object.fromEntries(urls.map((u, i) => [`--p${i}`, `url(${u})`])) : undefined), [urls]);
}
