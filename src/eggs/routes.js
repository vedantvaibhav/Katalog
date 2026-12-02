// Every place the palette and the terminal can jump to. Case studies come from src/cases.js.
import { CASES } from '../cases.js';

export const PAGES = [
    { label: 'Studio', href: '/', hint: 'Home, the 3D studio' },
    { label: 'The CRO loop', href: '/loop', hint: 'How it runs: one control, 300 variations, one winner, on repeat' },
    { label: 'Work', href: '/#/work', hint: 'Case studies' },
    { label: 'What we do', href: '/what-we-do', hint: 'What we hand you, and the Warehouse' },
    { label: 'The Warehouse', href: '/what-we-do#warehouse', hint: 'Every picture and test, remembered' },
    { label: 'Audit', href: '/audit', hint: 'Audit your catalog' },
    { label: 'Journal', href: '/journal', hint: 'Notes from the studio' },
    { label: 'Get in touch', href: '/#/contact', hint: 'Start a loop' },
    { label: 'Design system', href: '/design-system', hint: 'Tokens, type, components' }
];

export const WORK = CASES.map((c) => ({ label: c.name, href: `/#/work/${c.slug}`, hint: c.stat, slug: c.slug }));
