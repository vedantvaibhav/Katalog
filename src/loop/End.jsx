// The proof (two loops already running) and the close.
import { motion, useReducedMotion } from 'framer-motion';
import { crop } from './data.js';
import { Magnetic, Split, Ticker, Tile } from './fx.jsx';

const PROOF = [
    {
        name: 'SHEIN', href: '/#/work/shein', img: crop('shein', 0.47, 0.42, 0.42),
        line: 'A loop that keeps pace with the drops, with no shoot calendar to wait on.',
        stats: [['5,000+', 'SKUs a month'], ['5', 'images each, none reused'], ['50%', 'faster to live']]
    },
    {
        name: 'Derby', href: '/#/work/derby', img: crop('derby', 0.5, 0.42, 0.72),
        line: 'A loop pointed at performance: images tested until the ads paid back more.',
        stats: [['114%', 'better ROAS'], ['40%', 'lower content cost'], ['2,000+', 'images']]
    }
];

export function Proof() {
    return (
        <section className="wrap py-[var(--gap)]" aria-labelledby="proof-h">
            <h2 id="proof-h" className="h-page"><Split text="Loops already running" /><span className="dot">.</span></h2>
            <div className="hairgrid mt-8 md:grid-cols-2">
                {PROOF.map((p) => (
                    <a key={p.name} href={p.href} className="group relative block overflow-hidden">
                        <div className="grid grid-cols-[38%_1fr]">
                            <Tile crop={p.img} className="aspect-[4/5] transition-transform duration-700 ease-rise group-hover:scale-[1.04]" />
                            <div className="flex flex-col p-4 md:p-6">
                                <p className="brand text-[40px] text-cream md:text-[56px]">{p.name}</p>
                                <p className="mt-2 text-[14px] leading-snug text-cream-2">{p.line}</p>
                                <span className="brand mt-auto pt-4 text-[20px] text-cream-3 transition-colors group-hover:text-orange">Read the case study</span>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 border-t border-line-dark">
                            {p.stats.map(([n, l], i) => (
                                <div key={l} className={`p-3 md:p-5 ${i ? 'border-l border-line-dark' : ''}`}>
                                    <Ticker value={n} className="brand block text-[clamp(34px,9vw,72px)] text-orange md:text-[clamp(40px,4.4vw,72px)]" />
                                    <p className="mt-1 text-[12px] leading-tight text-cream-2 md:text-[13px]">{l}</p>
                                </div>
                            ))}
                        </div>
                        <span className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-orange transition-transform duration-500 ease-rise group-hover:scale-x-100" />
                    </a>
                ))}
            </div>
        </section>
    );
}

export function Close() {
    const reduce = useReducedMotion();
    return (
        <section className="relative overflow-hidden" aria-labelledby="close-h">
            <div aria-hidden="true" className="absolute inset-0" style={{ background: 'radial-gradient(90% 70% at 50% 110%, #eb6312 0%, #cc330a 22%, #8f0f08 45%, #1f0504 68%, transparent 88%)' }} />
            {!reduce && (
                <div aria-hidden="true" className="absolute inset-0">
                    {Array.from({ length: 22 }, (_, i) => (
                        <motion.span key={i} className="absolute bottom-0 h-1 w-1 rounded-full bg-orange-glow"
                            style={{ left: `${(i * 37) % 100}%`, boxShadow: '0 0 8px 2px rgba(255,138,61,.7)' }}
                            animate={{ y: [0, -520 - (i % 5) * 60], opacity: [0, 1, 0], x: [0, (i % 2 ? 1 : -1) * 30] }}
                            transition={{ duration: 6 + (i % 7), repeat: Infinity, delay: (i * 0.53) % 6, ease: 'easeOut' }} />
                    ))}
                </div>
            )}
            <div className="wrap relative flex min-h-[86svh] flex-col justify-end py-[var(--gap)]">
                <p className="font-serif text-[22px] italic text-cream-2 md:text-[30px]">One product is enough to begin.</p>
                <h2 id="close-h" className="brand mt-2 text-[clamp(84px,24vw,300px)] leading-[.8] text-cream">
                    <Split text="Start your" className="block" />
                    <span className="block"><Split text="loop" delay={0.15} /><span className="dot">.</span></span>
                </h2>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Magnetic href="/#/contact" className="btn text-[26px]">Start your loop</Magnetic>
                    <Magnetic href="/audit" className="btn-ghost bg-night/40 text-[26px] backdrop-blur">Audit your catalog first</Magnetic>
                </div>
            </div>
        </section>
    );
}
