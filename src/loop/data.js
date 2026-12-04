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
    vh: { src: '/work/van-heusen.jpg', w: 1100, h: 1513 },
    // sixteen variations of the same product (one Sloosh sheet, 5 Dec 2026: gen/sheets/variations-sheet.jpg)
    v01: { src: '/work/variations/v01.jpg', w: 820, h: 1016 },
    v02: { src: '/work/variations/v02.jpg', w: 820, h: 1015 },
    v03: { src: '/work/variations/v03.jpg', w: 820, h: 1015 },
    v04: { src: '/work/variations/v04.jpg', w: 820, h: 1017 },
    v05: { src: '/work/variations/v05.jpg', w: 820, h: 1032 },
    v06: { src: '/work/variations/v06.jpg', w: 820, h: 1031 },
    v07: { src: '/work/variations/v07.jpg', w: 820, h: 1031 },
    v08: { src: '/work/variations/v08.jpg', w: 820, h: 1034 },
    v09: { src: '/work/variations/v09.jpg', w: 820, h: 1036 },
    v10: { src: '/work/variations/v10.jpg', w: 820, h: 1035 },
    v11: { src: '/work/variations/v11.jpg', w: 820, h: 1035 },
    v12: { src: '/work/variations/v12.jpg', w: 820, h: 1037 },
    v13: { src: '/work/variations/v13.jpg', w: 820, h: 1012 },
    v14: { src: '/work/variations/v14.jpg', w: 820, h: 1010 },
    v15: { src: '/work/variations/v15.jpg', w: 820, h: 1010 },
    v16: { src: '/work/variations/v16.jpg', w: 820, h: 1013 }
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
