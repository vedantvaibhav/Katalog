// Tailwind is only loaded by the React pages (src/shared/tokens.css). The home keeps src/site.css.
/** @type {import('tailwindcss').Config} */
export default {
    content: ['./loop.html', './how-it-works.html', './audit.html', './journal.html', './design-system.html', './src/shared/**/*.{js,jsx}', './src/loop/**/*.{js,jsx}', './src/whatwedo/**/*.{js,jsx}', './src/audit/**/*.{js,jsx}', './src/journal/**/*.{js,jsx}', './src/eggs/**/*.{js,jsx}', './src/ds/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                // v2 (16 Dec 2026): the accent is green; `orange` is its old name, kept so the classes still work
                orange: { DEFAULT: '#22c55e', ink: '#15803d', glow: '#86efac' },
                green: { DEFAULT: '#22c55e', ink: '#15803d' },
                lime: '#d4f55a',
                panel: { lime: '#dcf78a', lilac: '#e4dcff', sky: '#cfe2ff', butter: '#fbf0a4', pink: '#ffd6ec' },
                ink: { DEFAULT: '#141414', 2: 'rgba(20,20,20,.68)', 3: 'rgba(20,20,20,.44)' },
                cream: { DEFAULT: '#f6efe6', 2: 'rgba(246,239,230,.68)', 3: 'rgba(246,239,230,.42)' },
                // cream and night: only the audit's story cards and the design system page (.ds-night) use them now
                night: { DEFAULT: '#1f0504', 2: '#2b0806', 3: '#3a0c07' },
                ember: { 1: '#1f0504', 2: '#8f0f08', 3: '#cc330a', 4: '#eb6312' },
                line: { DEFAULT: '#e2e2dd', dark: 'rgba(246,239,230,.12)' },
                // the white pages (zypsy-style): page, body copy, quiet meta, hairlines, soft fill
                paper: '#ffffff',
                body: '#5c5c5c',
                quiet: '#8a8a8a',
                hair: '#e2e2dd',
                fill: { DEFAULT: '#f3f3f0', 2: '#e8e8e3' }
            },
            fontFamily: {
                display: ['"Bebas Neue"', '"Arial Narrow"', 'Impact', 'sans-serif'],
                sans: ['Geist', '"Helvetica Neue"', 'Arial', 'sans-serif'],
                serif: ['"Instrument Serif"', 'Georgia', 'serif'],
                word: ['"Bricolage Grotesque"', 'sans-serif']
            },
            transitionTimingFunction: {
                rise: 'cubic-bezier(.19,1,.22,1)',
                swap: 'cubic-bezier(.65,0,.35,1)',
                ease: 'cubic-bezier(.2,.7,.1,1)'
            },
            backgroundImage: {
                studio: 'linear-gradient(180deg,#f0fac6 0%,#e2f59c 100%)'
            }
        }
    }
};
