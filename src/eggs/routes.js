// Every place the palette and the terminal can jump to. Case studies come from src/cases.js.
import { CASES } from '../cases.js';

export const PAGES = [
    { label: 'Studio', href: '/', hint: 'Home, the 3D studio' },
    { label: 'The loop', href: '/loop', hint: 'How the loop runs' },
    { label: 'Work', href: '/#/work', hint: 'Case studies' },
    { label: 'Services', href: '/#/services', hint: 'What we hand you' },
    { label: 'Audit', href: '/audit', hint: 'Audit your catalog' },
    { label: 'Journal', href: '/journal', hint: 'Notes from the studio' },
    { label: 'Get in touch', href: '/#/contact', hint: 'Start a loop' },
    { label: 'Design system', href: '/design-system', hint: 'Tokens, type, components' }
];

export const WORK = CASES.map((c) => ({ label: c.name, href: `/#/work/${c.slug}`, hint: c.stat, slug: c.slug }));
