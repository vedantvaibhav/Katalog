// The site: the home (the 3D studio, vanilla), and the React pages built for catalog@ktlg:
// the loop, the audit, the journal and the design system. Each is its own HTML entry.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const r = (p) => resolve(import.meta.dirname, p);
const ROUTES = ['design-system', 'loop', 'audit', 'journal'];

export default defineConfig({
    plugins: [react(), {
        // /loop, /audit, /journal, /design-system without .html on the dev server (Vercel's cleanUrls does it live)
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
                audit: r('audit.html'),
                journal: r('journal.html')
            }
        }
    }
});
