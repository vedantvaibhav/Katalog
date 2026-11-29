// The journal's posts: every content/journal/<slug>.md (files starting with "_" are drafts and
// left out of a production build), with their front matter parsed here and their bodies rendered
// with marked. Two blocks of our own sit in the markdown:
//   :::loop [title]        a highlighted callout card, closed by a line with ::: alone
//   ...
//   :::
//   :::stat value | label  a big number tile (consecutive ones share a row)
import { marked } from 'marked';

export const EMOTIONS = ['Joy', 'Trust', 'Desire', 'Calm', 'Wonder', 'Belonging', 'Anticipation', 'Surprise'];

// drafts (_name.md) load on the dev server only, so they never reach the production bundle
const files = {
    ...import.meta.glob(['/content/journal/*.md', '!/content/journal/_*.md'], { query: '?raw', import: 'default', eager: true }),
    ...(import.meta.env.DEV ? import.meta.glob('/content/journal/_*.md', { query: '?raw', import: 'default', eager: true }) : {})
};

marked.setOptions({ gfm: true, breaks: false });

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

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) => marked.parseInline(s.trim());

export const slugify = (s) => String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, '')
    .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 64) || 'section';

// The loop glyph: two arcs chasing each other, drawn inline in the callout's label.
const LOOP_GLYPH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-13.7 5.6"/><path d="M4 12a8 8 0 0 1 13.7-5.6"/><path d="M17.7 3v3.6h-3.6"/><path d="M6.3 21v-3.6h3.6"/></svg>';

function renderBody(body) {
    const lines = body.split('\n');
    const out = [];
    const blocks = [];
    const hold = (html) => { blocks.push(html); out.push('', `<!--JBLOCK${blocks.length - 1}-->`, ''); };
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const loop = /^:::\s*loop\b\s*(.*)$/.exec(line.trim());
        if (loop) {
            const inner = [];
            i++;
            while (i < lines.length && !/^:::\s*$/.test(lines[i].trim())) inner.push(lines[i++]);
            const title = loop[1] ? inline(loop[1]) : 'Inside the loop';
            hold(`<aside class="j-loop"><p class="j-loop-label">${LOOP_GLYPH}<span>${title}</span></p><div class="j-loop-body">${marked.parse(inner.join('\n'))}</div></aside>`);
            continue;
        }
        if (/^:::\s*stat\b/.test(line.trim())) {
            const stats = [];
            while (i < lines.length) {
                const t = lines[i].trim();
                const s = /^:::\s*stat\s+(.+?)\s*\|\s*(.+)$/.exec(t);
                if (s) { stats.push(s); i++; continue; }
                if (t === '' || t === ':::') {
                    // keep collecting across blank lines (and a stray closing fence) if another stat follows
                    let j = i;
                    while (j < lines.length && (lines[j].trim() === '' || lines[j].trim() === ':::')) j++;
                    if (j < lines.length && /^:::\s*stat\b/.test(lines[j].trim())) { i = j; continue; }
                    if (t === ':::') i++;
                }
                break;
            }
            i--;
            if (stats.length) {
                hold(`<div class="j-stats" data-n="${Math.min(stats.length, 3)}">${stats.map((s) => `<div class="j-stat"><p class="j-stat-value">${esc(s[1])}</p><p class="j-stat-label">${inline(s[2])}</p></div>`).join('')}</div>`);
            }
            continue;
        }
        out.push(line);
    }
    let html = marked.parse(out.join('\n'));
    html = html.replace(/<!--JBLOCK(\d+)-->/g, (_, n) => blocks[+n]);
    // a picture on its own line becomes a figure, its title (or alt) the caption
    html = html.replace(/<p>\s*(<img [^>]*>)\s*<\/p>/g, (_, img) => {
        const t = /title="([^"]*)"/.exec(img) || /alt="([^"]*)"/.exec(img);
        return `<figure class="j-figure">${img.replace('<img ', '<img loading="lazy" decoding="async" ')}${t && t[1] ? `<figcaption>${t[1]}</figcaption>` : ''}</figure>`;
    });
    // section ids for the table of contents
    const toc = [];
    const seen = {};
    html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, d, inner) => {
        let id = slugify(inner);
        seen[id] = (seen[id] || 0) + 1;
        if (seen[id] > 1) id += `-${seen[id]}`;
        const text = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
        if (d === '2') toc.push({ id, text });
        const dot = d === '2' && !/[.?!:…]\s*$/.test(text) ? '<span class="dot">.</span>' : '';
        return `<h${d} id="${id}">${inner}${dot}</h${d}>`;
    });
    const words = body.replace(/:::.*$/gm, '').split(/\s+/).filter(Boolean).length;
    return { html, toc, words };
}

const coverPath = (c) => {
    if (!c) return '';
    let p = c.trim().replace(/^\.?\/?public\//, '/');
    if (!p.startsWith('/') && !/^https?:/.test(p)) p = `/${p}`;
    return p;
};

function load() {
    const posts = [];
    for (const [path, raw] of Object.entries(files)) {
        const file = path.split('/').pop();
        if (file.startsWith('_') && import.meta.env.PROD) continue;
        const name = file.replace(/\.md$/, '');
        const { data, body } = parseFrontMatter(raw);
        if (!body.trim() && !data.title) continue;
        const { html, toc, words } = renderBody(body);
        const emotion = EMOTIONS.find((e) => e.toLowerCase() === String(data.emotion || '').toLowerCase()) || 'Wonder';
        posts.push({
            slug: slugify(data.slug || name.replace(/^_/, '')),
            title: data.title || name,
            dek: data.dek || '',
            emotion,
            order: Number.isFinite(parseFloat(data.order)) ? parseFloat(data.order) : 999,
            cover: coverPath(data.cover),
            readMinutes: Math.max(1, Math.round(parseFloat(data.readMinutes)) || Math.round(words / 230) || 1),
            draft: file.startsWith('_'),
            html, toc
        });
    }
    // drafts last, so a real post is always the featured one
    posts.sort((a, b) => (a.draft - b.draft) || (a.order - b.order) || a.title.localeCompare(b.title));
    return posts;
}

export const POSTS = load();
export const findPost = (slug) => POSTS.find((p) => p.slug === slug);
export function nextPost(slug) {
    if (POSTS.length < 2) return null;
    const i = POSTS.findIndex((p) => p.slug === slug);
    return POSTS[(i + 1) % POSTS.length];
}
