// Every place the palette and the terminal can jump to. Case studies come from src/cases.js.
import { CASES } from '../cases.js';

export const PAGES = [
    { label: 'Studio', href: '/', hint: 'Home, the 3D studio' },
    { label: 'The loop', href: '/loop', hint: 'How it runs: one photo, a few hundred takes, one winner, on repeat' },
    { label: 'Work', href: '/#/work', hint: 'Case studies' },
    { label: 'How it works', href: '/how-it-works', hint: 'What we hand you, and the Warehouse' },
    { label: 'The Warehouse', href: '/how-it-works#warehouse', hint: 'Every photo and test, remembered' },
    { label: 'Free audit', href: '/audit', hint: 'Audit my product page' },
    { label: 'Journal', href: '/journal', hint: 'Notes from the studio' },
    { label: 'Say hi', href: '/#/contact', hint: 'Send us one product' },
    { label: 'Design system', href: '/design-system', hint: 'Tokens, type, components' }
];

export const WORK = CASES.map((c) => ({ label: c.name, href: `/#/work/${c.slug}`, hint: c.stat, slug: c.slug }));
