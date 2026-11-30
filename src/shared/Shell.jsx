// The frame every React page sits in: the top bar (scrolls with its page, as on the home's pages),
// the page, the footer. Pages pass `current` so the nav shows where you are, in cream, not orange.
import { useEffect, useState } from 'react';
import { Mark } from './Mark.jsx';
import { NAV, NAME } from './copy.js';

export function TopBar({ current }) {
    const [open, setOpen] = useState(false);
    useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
    return (
        <header className="relative z-40">
            <div className="wrap flex items-center justify-between py-4">
                <a href="/" className="flex items-center gap-3 text-orange" aria-label={`${NAME}, home`}>
                    <Mark className="h-8 w-8" />
                    <span className="font-sans text-[15px] tracking-tight text-cream-2"><span className="text-cream">catalog</span><span className="text-orange">@</span>ktlg</span>
                </a>
                <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
                    {NAV.slice(1).map((l) => (
                        <a key={l.href} href={l.href} className={`brand text-[24px] transition-colors ${current === l.href ? 'text-cream' : 'text-cream-3 hover:text-orange'}`}>{l.label}</a>
                    ))}
                </nav>
                <button className="brand text-[24px] text-cream md:hidden" onClick={() => setOpen(true)} aria-label="Menu">Menu</button>
            </div>
            {open && (
                <div className="fixed inset-0 z-50 flex flex-col bg-night/95 backdrop-blur-xl">
                    <div className="wrap flex items-center justify-between py-4">
                        <span className="text-orange"><Mark className="h-8 w-8" /></span>
                        <button className="brand text-[24px] text-cream" onClick={() => setOpen(false)}>Close</button>
                    </div>
                    <nav className="wrap mt-8 flex flex-col gap-2" aria-label="Menu">
                        {NAV.map((l) => (
                            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="brand flex items-baseline gap-3 text-[56px] text-cream">
                                <span className="font-sans text-[13px] text-orange">{l.num}</span>{l.label}
                            </a>
                        ))}
                    </nav>
                </div>
            )}
        </header>
    );
}

export function Footer() {
    return (
        <footer className="relative mt-[var(--gap)] overflow-hidden border-t border-line-dark">
            <div className="wrap grid gap-8 py-12 md:grid-cols-[1fr_auto]">
                <div>
                    <p className="brand text-[clamp(56px,12vw,200px)] text-cream">catalog<span className="text-orange">@</span>ktlg</p>
                    <p className="mt-4 max-w-md text-cream-2">Autonomous cataloging loops for brands that live on their pictures. A ShopOS studio.</p>
                </div>
                <nav className="flex flex-col gap-1 md:items-end" aria-label="Footer">
                    {NAV.map((l) => <a key={l.href} href={l.href} className="brand text-[24px] text-cream-3 hover:text-orange">{l.label}</a>)}
                    <a href="/design-system" className="brand text-[24px] text-cream-3 hover:text-orange">Design system</a>
                </nav>
            </div>
        </footer>
    );
}

export function Shell({ current, children }) {
    return (
        <div className="grain relative min-h-screen">
            <TopBar current={current} />
            <main>{children}</main>
            <Footer />
        </div>
    );
}
