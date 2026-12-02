// Mounts a React page into #root and starts the site-wide Easter eggs (src/eggs/index.js).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import './tokens.css';
import { startEggs } from '../eggs/index.js';

export function mount(App) {
    // rendered at once, not on React's own schedule: the entry script holds the first frame (it is
    // render-blocking), so the page is there when the slide in from another page begins
    const root = createRoot(document.getElementById('root'));
    flushSync(() => root.render(<StrictMode><App /></StrictMode>));
    startEggs();
}
