// Two pages: the site, and the design system at /design-system.
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                main: resolve(import.meta.dirname, 'index.html'),
                design: resolve(import.meta.dirname, 'design-system.html')
            }
        }
    },
    plugins: [{
        // /design-system, without .html, on the dev server
        name: 'design-system-route',
        configureServer(server) {
            server.middlewares.use((req, _res, next) => {
                if (req.url === '/design-system' || req.url === '/design-system/') req.url = '/design-system.html';
                next();
            });
        }
    }]
});
