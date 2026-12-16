// The journal's ordering and front matter, with nothing that needs a browser (no marked): the
// reader (posts.js) and the build's virtual:journal-index (vite.config.js, which feeds the home's
// first three posts) share it, so the two can never disagree about which posts come first.

const unquote = (v) => {
    v = v.trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    return v.replace(/\\"/g, '"');
};

export function parseFrontMatter(raw) {
    const src = raw.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    const m = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(src);
    if (!m) return { data: {}, body: src };
    const data = {};
    for (const line of m[1].split('\n')) {
        const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line);
        if (kv) data[kv[1]] = unquote(kv[2]);
    }
    return { data, body: src.slice(m[0].length) };
}

export const slugify = (s) => String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, '')
    .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 64) || 'section';

// the order the pictures are handed out: the phone with its one orange tile first (it holds the
// featured card's wide crop), then neighbours that differ in colour and subject
export const THUMB_ORDER = [14, 7, 2, 4, 5, 11, 1, 16, 9, 6, 3, 13, 8, 12, 10, 15];

/** Sorts in place and gives every post its picture. Drafts last, so a real post is always the featured one. */
export function orderPosts(posts) {
    posts.sort((a, b) => (a.draft - b.draft) || (a.order - b.order) || a.title.localeCompare(b.title));
    // every post's picture: one of sixteen still lifes made in Sloosh as one 4x4 sheet, a product from
    // a different aisle in each (a ring, protein, a serum, a sneaker…; 16 Dec 2026, after the call) on
    // warm paper and our dot grid with a touch of green (public/journal/j01–j16.jpg; the sheet is
    // gen/sheets/journal-aisles-sheet.jpg; the phone is j14, the featured post's). Taken in turn, so
    // no two posts near each other share one
    posts.forEach((p, i) => { p.thumb = `/journal/j${String(THUMB_ORDER[i % THUMB_ORDER.length]).padStart(2, '0')}.jpg`; });
    return posts;
}
