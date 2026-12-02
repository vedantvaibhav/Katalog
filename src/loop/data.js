// The loop page's pictures and words. Every picture is one of the case study images in
// public/work/, cut into 4:5 tiles here (no generated images): a crop is a window on the image.

export const IMG = {
    catalog: { src: '/work/catalog.jpg', w: 1116, h: 2000 },
    celio: { src: '/work/celio.jpg', w: 1600, h: 1288 },
    crafeed: { src: '/work/crafeed.jpg', w: 1600, h: 1128 },
    derby: { src: '/work/derby.jpg', w: 1200, h: 1200 },
    ethnic: { src: '/work/ethnic-wear.jpg', w: 1600, h: 1073 },
    shein: { src: '/work/shein.jpg', w: 1600, h: 1073 },
    sneakers: { src: '/work/sneakers.jpg', w: 1600, h: 1073 },
    vh: { src: '/work/van-heusen.jpg', w: 1100, h: 1513 }
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A 4:5 window on an image, as fractions of it: centre (cx, cy), width wf of the image's width,
// then tightened by zoom (1 = as given).
export function crop(key, cx, cy, wf, zoom = 1) {
    const im = IMG[key];
    let w = (wf * im.w) / zoom;
    let h = w * 1.25;
    if (h > im.h) { h = im.h; w = h * 0.8; }
    const x = clamp(cx * im.w - w / 2, 0, im.w - w);
    const y = clamp(cy * im.h - h / 2, 0, im.h - h);
    return { key, x: x / im.w, y: y / im.h, w: w / im.w, h: h / im.h };
}

// The CSS that shows a crop filling its box.
export function cropStyle(c) {
    const px = c.w < 1 ? (c.x / (1 - c.w)) * 100 : 0;
    const py = c.h < 1 ? (c.y / (1 - c.h)) * 100 : 0;
    return {
        backgroundImage: `url(${IMG[c.key].src})`,
        backgroundSize: `${100 / c.w}% ${100 / c.h}%`,
        backgroundPosition: `${px}% ${py}%`
    };
}
