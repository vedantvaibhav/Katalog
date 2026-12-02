// The nine looks of the one product (public/work/catalog.jpg, a 3x3 sheet), cut once into small 4:5
// pictures for the wheel's scenes (Scenes.jsx). A scene is redrawn at a new size on every frame of a
// glide, and scaling the whole 1116 x 2000 sheet for each of its tiles is slow; nine pictures of
// about 350 x 430 are not. They are handed to CSS as --p0 … --p8 (object URLs), so a tile is just
// `background-image: var(--p3)`. Until they are cut a tile shows its soft fill.
import { useEffect, useMemo, useState } from 'react';
import { IMG, crop } from './data.js';

/** The window on each cell: a little inside it (the sheet has white gutters), at a height that suits the look. */
const DY = [0.42, 0.42, 0.42, 0.42, 0.4, 0.4, 0.42, 0.46, 0.42];
const WINDOWS = DY.map((dy, i) => crop('catalog', (i % 3 + 0.5) / 3, (Math.floor(i / 3) + dy) / 3, 0.31));

let cutting = null;
/** The nine looks as object URLs (or null if the sheet will not load). The audit's "One product, nine looks" sample uses them too. */
export function cut() {
    if (!cutting) {
        cutting = new Promise((res) => {
            const im = new Image();
            im.onerror = () => res(null);
            im.onload = () => {
                Promise.all(WINDOWS.map((c) => new Promise((done) => {
                    const sw = c.w * im.naturalWidth, sh = c.h * im.naturalHeight;
                    const cv = document.createElement('canvas');
                    cv.width = Math.round(sw); cv.height = Math.round(sh);
                    cv.getContext('2d').drawImage(im, c.x * im.naturalWidth, c.y * im.naturalHeight, sw, sh, 0, 0, cv.width, cv.height);
                    cv.toBlob((b) => done(b ? URL.createObjectURL(b) : null), 'image/jpeg', 0.9);
                }))).then((urls) => res(urls.every(Boolean) ? urls : null));
            };
            im.src = IMG.catalog.src;
        });
    }
    return cutting;
}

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

/** The style that carries the nine pictures (--p0 … --p8) to everything under it; empty until they are cut. */
export function usePics() {
    const urls = useLooks();
    return useMemo(() => (urls ? Object.fromEntries(urls.map((u, i) => [`--p${i}`, `url(${u})`])) : undefined), [urls]);
}
