// The site: the home (the 3D studio, vanilla), and the React pages built for ctrl:
// the loop, how it works (with the Warehouse), the free audit, the journal and the design system.
// Each is its own HTML entry; /cro, /what-we-do and /warehouse are small pages that forward to their new homes.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

const r = (p) => resolve(import.meta.dirname, p);
const ROUTES = ['design-system', 'loop', 'how-it-works', 'what-we-do', 'cro', 'warehouse', 'audit', 'journal'];

export default defineConfig({
    plugins: [react(), {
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
