// Mounts a React page into #root and starts the site-wide Easter eggs (src/eggs/index.js).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './tokens.css';
import { startEggs } from '../eggs/index.js';

export function mount(App) {
    createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
    startEggs();
}
