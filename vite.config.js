// The site: the home (the 3D studio, vanilla), and the React pages built for ctrl:
// the loop, how it works (with the Warehouse), the free audit, the journal and the design system.
// Each is its own HTML entry; /cro, /what-we-do and /warehouse are small pages that forward to their new homes.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
import { parseFrontMatter, slugify, orderPosts } from './src/journal/order.js';

const r = (p) => resolve(import.meta.dirname, p);
const JOURNAL_DIR = r('content/journal');
const JOURNAL_ID = 'virtual:journal-index';

// The journal's first three posts (title, dek, series, picture, read time) as a small module for the
// home, made from the same front matter and ordering as the reader (src/journal/order.js), so the home
// never loads marked or the posts' bodies. Drafts (_name.md) are left out.
function journalIndex() {
    const build = () => {
        const list = [];
        for (const file of readdirSync(JOURNAL_DIR)) {
            if (!file.endsWith('.md') || file.startsWith('_')) continue;
            const { data, body } = parseFrontMatter(readFileSync(resolve(JOURNAL_DIR, file), 'utf8'));
            if (!body.trim() && !data.title) continue;
            const words = body.replace(/:::.*$/gm, '').split(/\s+/).filter(Boolean).length;
            list.push({
                slug: slugify(data.slug || file.replace(/\.md$/, '')),
                title: data.title || file.replace(/\.md$/, ''),
                dek: data.dek || '',
                series: String(data.series || '').trim() || 'Brands and pictures',
                order: Number.isFinite(parseFloat(data.order)) ? parseFloat(data.order) : 999,
                draft: false,
                readMinutes: Math.max(1, Math.round(parseFloat(data.readMinutes)) || Math.round(words / 230) || 1)
            });
        }
        return list;
    };
    return {
        name: 'journal-index',
        resolveId: (id) => (id === JOURNAL_ID ? '\0' + JOURNAL_ID : null),
        load(id) {
            if (id !== '\0' + JOURNAL_ID) return null;
            const first = orderPosts(build()).slice(0, 3)
                .map(({ slug, title, dek, series, thumb, readMinutes }) => ({ slug, title, dek, series, thumb, readMinutes }));
            return `export default ${JSON.stringify(first)}`;
        },
        configureServer(server) {
            server.watcher.add(JOURNAL_DIR);
            const stale = (file) => {
                if (!file.startsWith(JOURNAL_DIR)) return;
                const mod = server.moduleGraph.getModuleById('\0' + JOURNAL_ID);
                if (mod) server.moduleGraph.invalidateModule(mod);
            };
            for (const ev of ['add', 'change', 'unlink']) server.watcher.on(ev, stale);
        }
    };
}

const ROUTES = ['design-system', 'loop', 'how-it-works', 'what-we-do', 'cro', 'warehouse', 'audit', 'journal'];

export default defineConfig({
    plugins: [react(), journalIndex(), {
        // the slide between pages: its styles and its small script go inline in every page's <head>, so
        // they are there for the first frame (src/shared/page-slide.css, page-slide.head.js)
        name: 'page-slide',
        transformIndexHtml() {
            return [
                { tag: 'style', attrs: { 'data-page-slide': '' }, children: readFileSync(r('src/shared/page-slide.css'), 'utf8'), injectTo: 'head-prepend' },
                { tag: 'script', attrs: { 'data-page-slide': '' }, children: readFileSync(r('src/shared/page-slide.head.js'), 'utf8'), injectTo: 'head-prepend' }
            ];
        }
    }, {
        // the React pages' entry script holds the first frame until the page is there (blocking="render"
        // in each .html). The build rewrites that tag and drops the attribute, so it goes back on here
        name: 'hold-first-frame',
        transformIndexHtml: {
            order: 'post',
            handler: (html) => (html.includes('id="root"')
                ? html.replace(/<script type="module"(?![^>]*blocking=)([^>]*\ssrc=)/g, '<script type="module" blocking="render"$1')
                : html)
        }
    }, {
        // /loop, /how-it-works, /audit, /journal, /design-system (and the forwarding /cro, /what-we-do, /warehouse) without .html on the dev server (Vercel's cleanUrls does it live)
        name: 'clean-routes',
        configureServer(server) {
            server.middlewares.use((req, _res, next) => {
                const m = /^\/([a-z-]+)\/?(\?.*)?$/.exec(req.url || '');
                if (m && ROUTES.includes(m[1])) req.url = `/${m[1]}.html${m[2] || ''}`;
                next();
            });
        }
    }],
    build: {
        rollupOptions: {
            input: {
                main: r('index.html'),
                design: r('design-system.html'),
                loop: r('loop.html'),
                howitworks: r('how-it-works.html'),
                whatwedo: r('what-we-do.html'),
                cro: r('cro.html'),
                warehouse: r('warehouse.html'),
                audit: r('audit.html'),
                journal: r('journal.html')
            }
        }
    }
});
