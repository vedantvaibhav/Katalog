// The frame every React page sits in, white after zypsy.com: the top bar (scrolls with its page),
// the page and the band on one white sheet, and the footer card held underneath it. Pages
// pass `current` (a NAV href) so the nav marks where you are: ink with a small orange dot before it.
import { useEffect, useRef, useState } from 'react';
import { Mark } from './Mark.jsx';
import { NAV, NAME } from './copy.js';
import { NAV_ICONS } from './nav-icons.js';
import { startRgbHover } from './rgb-hover.js';
import { footSnap } from './foot-snap.js';

// the footer's list: the nav (the loop and the Warehouse are in it now, after How it works)
const FOOT_NAV = NAV;
import { mountDotField } from './dot-field.js';

// The top bar sits exactly where the home's does (src/site.css `.top`, `.logo`): the logo's top and
// the nav's top 18px down, the mark 26px, ctrl 16px, the nav 16px/1.3. Styles: `.tb-*` in tokens.css.
function Logo() {
    return (
        <a href="/" className="tb-logo" aria-label={`${NAME}, home`}>
            <Mark className="tb-mark" gradient />
            <span className="tb-name">{NAME}</span>
        </a>
    );
}

// `back` ({ href, label, onClick? }): in the nav's place, only a way back ("← Journal"), at every
// width (it replaces Menu on phones). A journal post uses it; every other page keeps the nav.
function BackLink({ href, label, onClick }) {
    return (
        <a href={href} onClick={onClick} className="tb-back"><span aria-hidden="true">←</span> {label}</a>
    );
}

// The top bar's order, as on the home (16 Dec 2026): the pages beside the logo, then the two pills.
const PILL = { 'Say hi': 'nav-pill nav-hi', 'Free audit': 'nav-pill nav-go' };
const ROW = [...NAV.filter((l) => !PILL[l.label]), NAV.find((l) => l.label === 'Say hi'), NAV.find((l) => l.label === 'Free audit')];

export function TopBar({ current, back }) {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        document.body.style.overflow = open ? 'hidden' : '';
        if (!open) return;
        const k = (e) => e.key === 'Escape' && setOpen(false);
        addEventListener('keydown', k);
        return () => removeEventListener('keydown', k);
    }, [open]);
    return (
        back ? (
            <header className="tb">
                <Logo />
                <BackLink {...back} />
            </header>
        ) : <header className="tb">
            <Logo />
            <nav className="tb-nav" aria-label="Main">
                {ROW.map((l) => (
                    <a key={l.href} href={l.href} className={PILL[l.label] || undefined} aria-current={current === l.href ? 'page' : undefined}>
                        {NAV_ICONS[l.label] && <span className="nav-ic-wrap" aria-hidden="true" dangerouslySetInnerHTML={{ __html: NAV_ICONS[l.label] }} />}
                        {l.label}
                    </a>
                ))}
            </nav>
            <button type="button" className="tb-menu" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="menu">Menu</button>
            {open && (
                <div id="menu" className="fixed inset-0 z-50 flex flex-col bg-paper" role="dialog" aria-modal="true" aria-label="Menu">
                    <div className="tb">
                        <Logo />
                        <button type="button" className="tb-menu" onClick={() => setOpen(false)} autoFocus>Close</button>
                    </div>
                    <nav className="mt-10 flex w-full flex-col px-[var(--edge)]" aria-label="Menu">
                        {ROW.map((l) => (
                            <a key={l.href} href={l.href} onClick={() => setOpen(false)} aria-current={current === l.href ? 'page' : undefined}
                                className={`flex items-center gap-3 border-b border-hair py-3 font-display text-[52px] uppercase leading-none tracking-[0.005em] ${current === l.href ? 'text-ink' : 'text-quiet'}`}>
                                {current === l.href && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-orange" />}{l.label}
                            </a>
                        ))}
                    </nav>
                </div>
            )}
        </header>
    );
}

// The band each page ends on, before the footer: the loop drawn in ASCII (src/shared/dot-field.js)
// turning slowly behind one line and a pill. The home's pages build the same thing in src/site.css.
export function Band({ title = 'Send us one product.' }) {
    const field = useRef(null);
    useEffect(() => {
        if (!field.current) return;
        const stop = mountDotField(field.current);
        return stop;
    }, []);
    return (
        <section className="band" aria-labelledby="band-h">
            <canvas ref={field} className="band-dots" aria-hidden="true" />
            <div className="band-copy">
                <p className="band-label">Say hi</p>
                <h2 id="band-h" className="band-h">{title}</h2>
                <p className="band-line">We'll make its first challengers and race them against what you run today.</p>
                <a href="/#/contact" className="band-cta">Book a call<span className="band-chip" aria-hidden="true"><svg width="15" height="13" viewBox="0 0 16 14"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span></a>
            </div>
        </section>
    );
}

// The footer: dark, edge to edge (the owner's reference was only a starting point, 2 Dec 2026): all
// the words on the left, the nav on the right, a faint ctrl along its foot, the ShopOS credit bottom right as a
// terminal line, "~/ktlg $ product of ✳ shopos labs" with a blinking caret (the Design system link and the to-top button went: the owner, 2 Dec 2026). Held underneath the
// page (sticky at the foot, z 0), which lifts off it at the end (`.sheet` above it is z 1 and opaque).
export function Footer({ current }) {
    return (
        <footer className="foot">
            <div className="foot-card">
                <div className="foot-top">
                    <nav aria-label="Footer" className="foot-nav">
                        <ul>
                            {FOOT_NAV.map((l) => <li key={l.href}><a href={l.href} aria-current={current === l.href ? 'page' : undefined}>{l.label}</a></li>)}
                        </ul>
                    </nav>
                    <div className="foot-info">
                        <Mark className="foot-mark" />
                        <p className="foot-line">Conversion rate optimisation for product pages.</p>
                        <p className="foot-copy">© 2026 {NAME}</p>
                    </div>
                </div>
                <div className="foot-base">
                    <p className="foot-word" aria-hidden="true">{NAME}</p>
                    <a className="foot-studio" href="https://shopos.ai" target="_blank" rel="noopener" aria-label="Product of ShopOS Labs">
                        <span className="fs-p" aria-hidden="true">~/ktlg $</span>
                        <span aria-hidden="true">product of</span>
                        <img src="/brand/shopos-mark.svg" alt="" width="240" height="255" loading="lazy" draggable="false" />
                        <b aria-hidden="true">shopos labs</b>
                        <i className="fs-caret" aria-hidden="true" />
                    </a>
                </div>
            </div>
        </footer>
    );
}

// `band`: the band's headline (default "Send us one product."), or false for none.
// `back`: { href, label, onClick? } shows only a back link in the top bar instead of the nav.
export function Shell({ current, band, back, children }) {
    // the chromatic split on every card picture, page-wide (src/shared/rgb-hover.js)
    useEffect(() => startRgbHover(), []);
    // near the end of the page the scroll settles on the footer, or back off it (src/shared/foot-snap.js)
    useEffect(() => footSnap(window, () => document.querySelector('footer.foot')), []);
    return (
        <div className="relative min-h-screen bg-paper">
            <div className="sheet">
                <TopBar current={current} back={back} />
                <main>{children}</main>
                {band !== false && <Band title={band || undefined} />}
            </div>
            <Footer current={current} />
        </div>
    );
}
