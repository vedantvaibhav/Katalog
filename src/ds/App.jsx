// /design-system: ctrl, the design system. What it SAYS is current (2 Dec 2026): the rules, the
// voice, the tokens, the type scale, the motion and the pieces on the pages today all come from
// ./data.js, which mirrors CLAUDE.md's "ctrl design rules". What it LOOKS like is not: it still
// wears the older night look and Bebas lettering inside `.ds-night`, and its "night kit"
// (src/shared/ui) is used by no other page now. A re-skin to white is still to do; the white
// panel in Components (`.ds-day`) shows today's pieces as they really are.
import { useState } from 'react';
import { Shell } from '../shared/Shell.jsx';
import { Mark } from '../shared/Mark.jsx';
import { NAME, PITCH, LOOP, ENGINES } from '../shared/copy.js';
import { BRANDS } from '../brands.js';
import {
    ShimmerText, ScrambleText, SplitReveal, NumberTicker, Marquee, SpotlightCard, BorderBeam,
    EmberBackground, GridBeams, MagneticButton, OrbitRing, Terminal, StoryProgress,
    Burst, Ring, HalfMoon, Wave, Flower
} from '../shared/ui/index.js';
import { RULES, NEVER, VOICE, PAGE, NIGHT, EMBER, SCALE, CURVES, MOTION, PIECES } from './data.js';
import { Section, SideIndex, ChipIndex, useActiveSection, Swatch, CodeLine, CurveCard, TypeTester, CopyRules } from './parts.jsx';

const IMPORT = (names) => `import { ${names} } from '../shared/ui/index.js';`;

const TERMINAL = [
    { cmd: 'ktlg loop --product "your product" --goal "more sales"', out: 'Deconstructed into one outcome. Building the loop.' },
    { cmd: 'ktlg run --batch next', out: 'Made in Sloosh. Two AI QC layers, then a human check.' },
    { cmd: 'ktlg test --all', out: 'Several hundred image tests at once. The Warehouse remembers the winner.' }
];

function Hero() {
    return (
        <EmberBackground className="flex min-h-[92svh] items-end">
            <div className="wrap w-full pb-12 pt-32 md:pb-16">
                <p className="font-serif text-[clamp(22px,3vw,34px)] italic leading-tight text-cream-2">{NAME}, the design system</p>
                <h1 className="brand mt-3 text-[clamp(88px,min(25vw,32svh),360px)] leading-[.8] text-cream">
                    <ScrambleText text="Design" className="block" duration={1100} />
                    <span className="block"><ScrambleText text="system" duration={1300} /><span className="dot">.</span></span>
                </h1>
                <div className="mt-10 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,460px)] md:items-end">
                    <div>
                        <p className="max-w-[46ch] text-[17px] leading-relaxed text-cream-2">The rules, colours, type, motion and pieces every {NAME} page is made of, as settled on 2 Dec 2026 and renamed on 11 Dec 2026. The pages are white and set in Geist. This page still wears the older night look and is next to be redrawn: read it for what it says, not how it is dressed.</p>
                        <div className="mt-6 flex flex-wrap gap-3">
                            <MagneticButton href="#overview">Read the rules</MagneticButton>
                            <CopyRules className="btn-ghost" />
                        </div>
                    </div>
                    <Terminal lines={[{ cmd: 'open design-system', out: 'Rules, voice, tokens, type, motion, components, mark.' }]} />
                </div>
            </div>
        </EmberBackground>
    );
}

function Overview() {
    return (
        <Section id="overview" n="01" title="Overview" lede="Every page but the home is white, set in Geist, and ends on the band and the dark footer. The home is the studio: one gradient, the garments, cream type. Thirteen rules, read off the pages the owner has shaped.">
            <ol className="hairgrid sm:grid-cols-2 xl:grid-cols-3">
                {RULES.map(([k, v], i) => (
                    <li key={k} className="relative min-w-0 p-[var(--pad)]">
                        <p className="mono-prompt text-[12px] text-orange">{String(i + 1).padStart(2, '0')}</p>
                        <p className="brand mt-2 text-[30px] text-cream">{k}</p>
                        <p className="mt-1 text-[15px] leading-relaxed text-cream-2">{v}</p>
                    </li>
                ))}
            </ol>
            <div className="mt-8 hairgrid md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <div className="min-w-0 p-[var(--pad)]">
                    <p className="brand text-[30px] text-cream">Never</p>
                    <ul className="mt-2 grid gap-x-8 gap-y-1 text-[15px] leading-relaxed text-cream-2 sm:grid-cols-2">
                        {NEVER.map((n) => <li key={n} className="flex gap-2"><span aria-hidden="true" className="text-orange">×</span><span>{n}</span></li>)}
                    </ul>
                </div>
                <div className="flex min-w-0 flex-col justify-end gap-3 p-[var(--pad)]">
                    <p className="text-[15px] text-cream-2">Hand the rules to a person or an agent.</p>
                    <CopyRules className="btn w-full px-3" />
                </div>
            </div>
            <div className="mt-8 hairgrid sm:grid-cols-2">
                {[
                    ['CLAUDE.md', 'The same rules for whoever works on the site next: “ctrl design rules”'],
                    ['src/shared/tokens.css', 'The React pages: tokens, type, the intro, tags, buttons, the top bar, the band, the footer'],
                    ['src/site.css', 'The home and its pages (Work, a case study, the contact page): the same values'],
                    ['src/shared/Shell.jsx', 'The frame of every React page: top bar (with its back option), band, footer'],
                    ['src/shared/rgb-hover.js · dot-field.js · foot-snap.js', 'The card hover, the band’s dots, the footer’s snap'],
                    ['src/shared/copy.js', 'The name, the nav and the positioning'],
                    ['tailwind.config.js', 'The same colours and curves as utilities'],
                    ['public/brand/ktlg-mark.svg', 'The K']
                ].map(([f, l]) => (
                    <div key={f} className="min-w-0 p-[var(--pad)]">
                        <p className="mono-prompt break-words text-[13px] text-cream">{f}</p>
                        <p className="mt-1 text-[15px] text-cream-3">{l}</p>
                    </div>
                ))}
            </div>
        </Section>
    );
}

function Voice() {
    return (
        <Section id="voice" n="02" title="Name and voice" lede="ctrl: always in lower case. Set in Geist 500 beside the mark in the top bar; large, light and faint along the foot of the footer.">
            <div className="hairgrid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="flex min-w-0 flex-col justify-between gap-6 p-[var(--pad)]">
                    <p className="break-words font-sans text-[clamp(36px,5vw,64px)] font-medium leading-none tracking-tight text-cream">{NAME}</p>
                    <p className="text-[15px] text-cream-3">In running text: ctrl, in lower case.</p>
                </div>
                <div className="flex min-w-0 flex-col justify-between gap-6 p-[var(--pad)]">
                    <p className="font-sans text-[clamp(52px,6.5vw,104px)] font-light leading-none tracking-[-0.05em] text-cream/30">{NAME}</p>
                    <p className="text-[15px] text-cream-3">In the footer: Geist 300, faint and sharp. Never blurred, never in Bebas.</p>
                </div>
            </div>
            <div className="mt-8 border border-line-dark p-[var(--pad)] md:p-10">
                <p className="mb-4 text-[13px] text-cream-3">The positioning, from src/shared/copy.js</p>
                <SplitReveal text={PITCH} className="max-w-[34ch] text-[clamp(22px,3.2vw,40px)] leading-[1.2] text-cream" stagger={0.025} />
            </div>
            <div className="mt-8 hairgrid">
                {VOICE.map((v) => (
                    <div key={v[1]} className="grid min-w-0 gap-3 p-[var(--pad)] sm:grid-cols-2">
                        <p className="text-[16px] text-cream"><span className="brand mr-2 text-[20px] text-orange">Say</span>{v[1]}</p>
                        <p className="text-[16px] text-cream-3"><span className="brand mr-2 text-[20px] text-cream-3">Never</span>{v[3]}</p>
                    </div>
                ))}
            </div>
            <p className="mt-6 max-w-[60ch] text-[15px] text-cream-2">Frame everything forward: what a brand can test next, where it has room to grow. Say each idea in our own words, with the number from the case study it belongs to. One idea a screen. Say it once, plainly.</p>
        </Section>
    );
}

function Colour() {
    return (
        <Section id="colour" n="03" title="Colour" lede="White, ink and three greys do nearly all the work. Orange is the one accent. The studio gradient belongs to the home. Click a swatch to copy its value.">
            <h3 className="brand mb-4 text-[34px] text-cream">The pages <span className="font-sans text-[15px] normal-case tracking-normal text-cream-3">src/shared/tokens.css · src/site.css</span></h3>
            <div className="grid grid-cols-2 gap-px border border-[#e8e8e8] bg-[#e8e8e8] md:grid-cols-3 xl:grid-cols-5">
                {PAGE.map(([n, t, v, u]) => <Swatch key={t} name={n} token={t} value={v} use={u} day />)}
            </div>
            <h3 className="brand mb-4 mt-10 text-[34px] text-cream">The home’s studio <span className="font-sans text-[15px] normal-case tracking-normal text-cream-3">--studio · bg-studio · ember-1…4</span></h3>
            <div className="border border-line-dark">
                <div className="h-48 bg-studio md:h-64" />
                <div className="grid grid-cols-4 gap-px bg-line-dark">
                    {EMBER.map(([t, v]) => (
                        <div key={t} className="min-w-0 bg-night p-3">
                            <span className="block h-6 w-6" style={{ background: v }} />
                            <p className="mono-prompt mt-2 truncate text-[12px] text-cream">{t}</p>
                            <p className="mono-prompt truncate text-[12px] text-cream-3">{v}</p>
                        </div>
                    ))}
                </div>
            </div>
            <p className="mt-4 max-w-[60ch] text-[15px] text-cream-3">Dark at the top, orange at the foot, never yellow, and the same behind every garment. Type on it is cream #f6efe6; the button on it is near black, never orange.</p>
            <h3 className="brand mb-4 mt-10 text-[34px] text-cream">Night <span className="font-sans text-[15px] normal-case tracking-normal text-cream-3">the audit’s story cards and this page only</span></h3>
            <div className="hairgrid grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {NIGHT.map(([n, t, v, u]) => <Swatch key={t} name={n} token={t} value={v} use={u} />)}
            </div>
        </Section>
    );
}

function Type() {
    return (
        <Section id="type" n="04" title="Typography" lede="Geist, and only Geist, on every page: light (300) for headlines, regular for everything you read, medium for buttons and tags. Sentence case. A headline is two lines at most at every width.">
            <div className="hairgrid md:grid-cols-3">
                <div className="min-w-0 p-[var(--pad)] md:col-span-2"><p className="font-sans text-[120px] font-light leading-[.85] tracking-[-0.04em] text-cream">Aa</p><p className="mt-4 font-sans text-[24px] text-cream">Geist</p><p className="text-[15px] text-cream-3">300 headlines · 400 copy, names, nav · 500 buttons, tags, the logo’s ctrl. The only face on the pages and on the home.</p></div>
                <div className="min-w-0 p-[var(--pad)]"><p className="brand text-[120px] leading-[.85] text-cream-3">Aa</p><p className="mt-4 font-sans text-[24px] text-cream">Bebas Neue</p><p className="text-[15px] text-cream-3">Not on the pages. Only the audit’s story cards (they are saved as pictures) and this page’s old headings. The loader flickers its K through other faces for a moment; nothing else does.</p></div>
            </div>
            <div className="mt-8 hairgrid">
                {SCALE.map(([role, face, size, cls, px, weight]) => (
                    <div key={role} className="grid min-w-0 items-baseline gap-2 p-[var(--pad)] md:grid-cols-[minmax(0,1fr)_300px]">
                        <p className="min-w-0 truncate font-sans text-cream" style={{ fontSize: px, fontWeight: weight, letterSpacing: px > 30 ? '-0.035em' : undefined, lineHeight: 1.1 }}>{role}</p>
                        <p className="text-[13px] text-cream-3"><span className="text-cream-2">{face}</span> · {size} · <span className="mono-prompt">{cls}</span></p>
                    </div>
                ))}
            </div>
            <h3 className="brand mb-4 mt-10 text-[34px] text-cream">Try it</h3>
            <TypeTester />
        </Section>
    );
}

function Motion() {
    return (
        <Section id="motion" n="05" title="Motion" lede="Quick and quiet. Things rise a little and fade in; pinned scenes glide to where the scroll points; nothing bounces. Every move has a still for reduced motion.">
            <div className="hairgrid sm:grid-cols-2 lg:grid-cols-3">
                {CURVES.map(([n, c, d, u]) => <CurveCard key={n} name={n} curve={c} dur={d} use={u} />)}
            </div>
            <dl className="mt-8 hairgrid sm:grid-cols-2">
                {MOTION.map(([k, v]) => (
                    <div key={k} className="min-w-0 p-[var(--pad)]">
                        <dt className="brand text-[26px] text-cream">{k}</dt>
                        <dd className="mt-1 text-[15px] leading-relaxed text-cream-2">{v}</dd>
                    </div>
                ))}
            </dl>
        </Section>
    );
}

const SHAPES = [
    ['Burst', Burst, 'Energy, a launch, a new drop.'],
    ['Ring', Ring, 'The loop: round and round, learning.'],
    ['Half moon', HalfMoon, 'Night, the studio after dark.'],
    ['Wave', Wave, 'Signal: tests running, results coming in.'],
    ['Flower', Flower, 'Takes: one product, many photos.']
];
function Shapes() {
    return (
        <Section id="shapes" n="06" title="Shapes" lede="Five shapes from the night kit, as SVG in currentColor. Not on the white pages today: the pages carry pictures, tags and type, and no ornaments.">
            <div className="hairgrid grid-cols-2 md:grid-cols-5">
                {SHAPES.map(([n, S, l], i) => (
                    <div key={n} className="flex min-w-0 flex-col p-[var(--pad)]">
                        <div className="grid aspect-square place-items-center text-orange"><S size={120} spin={i === 0 || i === 4 ? 40 : false} className="h-auto w-[80%]" /></div>
                        <p className="brand mt-2 text-[26px] text-cream">{n}</p>
                        <p className="text-[13px] text-cream-3">{l}</p>
                    </div>
                ))}
                <div className="relative col-span-2 min-h-[180px] overflow-hidden bg-studio p-[var(--pad)] md:col-span-5 md:min-h-[260px]">
                    <Burst size={400} spin={60} className="absolute -right-24 -top-24 h-auto w-[60%] max-w-[420px] text-orange opacity-90 md:-right-10" />
                    <HalfMoon size={200} className="absolute -bottom-10 left-[30%] h-auto w-[28%] max-w-[240px] text-night" />
                    <p className="brand relative text-[clamp(44px,8vw,96px)] text-cream">On the gradient<span className="dot">.</span></p>
                </div>
            </div>
            <CodeLine code={IMPORT('Burst, Ring, HalfMoon, Wave, Flower')} />
        </Section>
    );
}

function Demo({ name, line, imp, children, className = '', pad = true }) {
    return (
        <div className={`flex min-w-0 flex-col bg-night ${className}`}>
            <div className={`relative flex min-h-[220px] flex-1 flex-col justify-center overflow-hidden ${pad ? 'p-[var(--pad)]' : ''}`}>{children}</div>
            <div className="border-t border-line-dark p-[var(--pad)] pb-3">
                <p className="brand text-[28px] text-cream">{name}</p>
                <p className="text-[15px] text-cream-3">{line}</p>
            </div>
            <CodeLine code={IMPORT(imp || name)} />
        </div>
    );
}

function Story() {
    const [i, setI] = useState(0);
    const l = LOOP[i];
    return (
        <div className="relative mx-auto flex aspect-[9/14] w-full max-w-[280px] flex-col overflow-hidden bg-studio p-4">
            <StoryProgress count={LOOP.length} duration={3.2} index={i} onChange={setI} />
            <div className="mt-auto">
                <p className="mono-prompt text-[12px] text-cream-2">{l.n} / 04</p>
                <p className="brand mt-1 text-[48px] text-cream">{l.title}<span className="text-night">.</span></p>
                <p className="mt-1 text-[15px] leading-snug text-cream">{l.line}</p>
            </div>
        </div>
    );
}

const ARROW = <svg width="15" height="13" viewBox="0 0 16 14" aria-hidden="true"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// Today's pieces, live, on white as the pages have them (.ds-day undoes the night look inside it).
function Today() {
    return (
        <div className="ds-day">
            <div className="intro">
                <p className="intro-h hd-xl">A headline of two lines at most.</p>
                <p className="intro-p t-body">The subtext sits on the right, level with the headline’s last line, and only where it earns its place.</p>
            </div>
            <div className="ds-day-row">
                <a href="/#/work/shein" className="group block" data-rgb>
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[10px] bg-fill">
                        <img src="/work/shein.jpg" alt="" loading="lazy" style={{ objectPosition: '50% 22%' }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-ease group-hover:scale-[1.02]" />
                        <div className="img-tags"><span className="img-tag">Product photos</span><span className="img-tag">A glass tag</span></div>
                    </div>
                    <p className="t-card mt-4 flex items-baseline justify-between gap-4"><span>The name, with an arrow</span><span aria-hidden="true" className="text-quiet transition-colors duration-300 group-hover:text-orange">→</span></p>
                    <p className="t-body mt-1">One line under it. Hover for the split, the lean and the orange arrow.</p>
                </a>
                <div className="ds-day-bits">
                    <div><p className="t-meta">The pill button</p><a href="/#/contact" className="band-cta">Book a call<span className="band-chip" aria-hidden="true">{ARROW}</span></a></div>
                    <div><p className="t-meta">Plain buttons, inside a flow</p><p className="flex flex-wrap gap-2"><button type="button" className="btn">Choose pictures</button><button type="button" className="btn-ghost">Copy summary</button></p></div>
                    <div><p className="t-meta">A text link</p><p><a href="/loop" className="cta">↳ See how the loop works</a></p></div>
                    <div><p className="t-meta">A tag, and chips</p><p className="flex flex-wrap items-center gap-2"><span className="tag">A sample, not client data.</span><span className="ds-chip" data-on="">All</span><span className="ds-chip">Under the hood</span></p></div>
                </div>
            </div>
        </div>
    );
}

function Components() {
    const chip = (t) => <span className="brand whitespace-nowrap border border-line-dark bg-night px-2 pb-0.5 pt-1 text-[15px] text-cream-2">{t}</span>;
    return (
        <Section id="components" n="07" title="Components" lede="First the pieces the pages are made of today, shown as they are on white. Then the older night kit, kept in src/shared/ui/, which no page uses now.">
            <Today />
            <dl className="mt-8 hairgrid sm:grid-cols-2 xl:grid-cols-3">
                {PIECES.map(([k, where, v]) => (
                    <div key={k} className="min-w-0 p-[var(--pad)]">
                        <dt className="brand text-[26px] text-cream">{k}</dt>
                        <dd className="mono-prompt mt-1 break-words text-[12px] text-cream-3">{where}</dd>
                        <dd className="mt-2 text-[15px] leading-relaxed text-cream-2">{v}</dd>
                    </div>
                ))}
            </dl>
            <h3 className="brand mb-2 mt-12 text-[34px] text-cream">The night kit <span className="font-sans text-[15px] normal-case tracking-normal text-cream-3">src/shared/ui/ · not on the pages</span></h3>
            <p className="mb-6 max-w-[60ch] text-[15px] text-cream-3">Built for the night pages that came before the white ones. Kept, and safe with reduced motion, but nothing on the site uses it except this page.</p>
            <div className="hairgrid md:grid-cols-2 xl:grid-cols-3">
                <Demo name="ShimmerText" line="A band of ember light across the letters.">
                    <ShimmerText as="p" className="brand text-[clamp(44px,4.2vw,64px)]">Autonomous loops<span>.</span></ShimmerText>
                </Demo>
                <Demo name="ScrambleText" line="Letters settle left to right, on hover or in view.">
                    <ScrambleText as="p" text="Hover to decode" trigger="both" className="brand cursor-default text-[clamp(44px,4.2vw,64px)] text-cream" tabIndex={0} />
                </Demo>
                <Demo name="SplitReveal" line="Words or letters rise out of a mask on scroll.">
                    <SplitReveal by="char" text="We hand you outcomes." className="brand text-[clamp(44px,4.2vw,64px)] text-cream" />
                </Demo>
                <Demo name="NumberTicker" line="Counts up once, in tabular figures.">
                    <div className="grid grid-cols-2 gap-px bg-line-dark">
                        {[[5000, '+', 'SKUs a month, SHEIN'], [114, '%', 'better ROAS, Derby'], [50000, '', 'assets, Van Heusen'], [88, '%', 'fewer attempts, SHEIN']].map(([v, s, l]) => (
                            <div key={l} className="min-w-0 bg-night p-3">
                                <NumberTicker value={v} suffix={s} className="brand block text-[44px] text-orange" />
                                <p className="text-[12px] text-cream-3">{l}</p>
                            </div>
                        ))}
                    </div>
                </Demo>
                <Demo name="Marquee" line="Endless, pauses under the pointer." pad={false}>
                    <div className="space-y-px">
                        <Marquee speed={30} label="Results">
                            {['SHEIN 5,000+ SKUs a month', 'Derby 114% better ROAS', 'Van Heusen 10,000 retailers', 'Crafeed 5.2 average ROAS'].map((t) => (
                                <span key={t} className="brand flex items-center gap-4 whitespace-nowrap px-4 py-3 text-[30px] text-cream">{t}<span className="text-orange">✦</span></span>
                            ))}
                        </Marquee>
                        <Marquee speed={60} direction="right" label="Brands">
                            {BRANDS.slice(0, 14).map(([f, n, w, h]) => (
                                <span key={f} className="grid h-16 w-32 place-items-center border-r border-[#e4e2dc] bg-white"><img src={`/brands/${f}.png`} alt={n} width={w} height={h} loading="lazy" className="h-auto max-h-[40%] w-auto max-w-[62%] object-contain" /></span>
                            ))}
                        </Marquee>
                    </div>
                </Demo>
                <Demo name="SpotlightCard" line="A glow and a bright hairline that follow the pointer.">
                    <div className="grid gap-3">
                        {ENGINES.map((e) => (
                            <SpotlightCard key={e.name} className="p-4">
                                <p className="brand text-[30px] text-cream">{e.name}</p>
                                <p className="text-[15px] text-cream-2">{e.line}</p>
                            </SpotlightCard>
                        ))}
                    </div>
                </Demo>
                <Demo name="BorderBeam" line="A light that travels the border of its parent.">
                    <div className="relative border border-line-dark p-5">
                        <BorderBeam duration={4} />
                        <p className="brand text-[34px] text-cream">Quality check</p>
                        <p className="text-[15px] text-cream-2">Two AI QC layers, then a human check.</p>
                    </div>
                </Demo>
                <Demo name="EmberBackground" line="Night, the gradient glowing from below, drifting sparks." pad={false}>
                    <EmberBackground className="flex min-h-[260px] flex-1 items-end p-[var(--pad)]">
                        <p className="brand text-[56px] text-cream">After dark<span className="dot">.</span></p>
                    </EmberBackground>
                </Demo>
                <Demo name="GridBeams" line="A hairline grid with pulses of light along it." pad={false}>
                    <GridBeams className="flex min-h-[260px] flex-1 items-center justify-center p-[var(--pad)]" cell={40} beams={10}>
                        <p className="brand text-center text-[44px] text-cream">Work runs in batches<span className="dot">.</span></p>
                    </GridBeams>
                </Demo>
                <Demo name="MagneticButton" line="Leans toward the pointer, springs back.">
                    <div className="flex flex-wrap items-center justify-center gap-4">
                        <MagneticButton href="/#/contact">Say hi</MagneticButton>
                        <MagneticButton className="btn-ghost" href="/loop">See the loop</MagneticButton>
                    </div>
                </Demo>
                <Demo name="OrbitRing" line="Things circling a core, upright as they go.">
                    <OrbitRing size={300} core={<span className="grid h-16 w-16 place-items-center bg-night text-orange shadow-[0_0_60px_rgba(255,91,15,.45)]"><Mark className="h-9 w-9" /></span>}
                        rings={[[chip('Product'), chip('Goal'), chip('Loops'), chip('Outcomes')], [chip('Sloosh'), chip('The Warehouse'), chip('QC'), chip('Dashboard')]]} />
                </Demo>
                <Demo name="Terminal" line="The studio’s prompt, typing.">
                    <Terminal lines={TERMINAL} />
                </Demo>
                <Demo name="StoryProgress" line="Segmented bars over a story. Hold to pause.">
                    <Story />
                </Demo>
                <Demo name="Shapes" line="Burst, Ring, HalfMoon, Wave, Flower." imp="Burst, Ring, HalfMoon, Wave, Flower" className="xl:col-span-2">
                    <div className="flex items-center justify-center gap-3 text-orange">
                        <Burst size={56} /><Ring size={56} /><HalfMoon size={56} /><Wave size={56} /><Flower size={56} />
                    </div>
                </Demo>
            </div>
        </Section>
    );
}

function MarkSection() {
    return (
        <Section id="mark" n="08" title="Mark" lede="The C, drawn in the K’s manner, always in orange, 26px in the top bar with ctrl beside it in Geist 500 16px. It never moves or turns on hover: a band of light runs across it.">
            <div className="hairgrid md:grid-cols-3">
                <div className="grid aspect-square min-w-0 place-items-center p-10 text-orange"><Mark className="w-1/2" title="The C mark on night" /></div>
                <div className="grid aspect-square min-w-0 place-items-center bg-studio p-10 text-orange" style={{ background: 'linear-gradient(180deg,#1f0504 0%,#8f0f08 45%,#cc330a 80%,#eb6312 100%)' }}>
                    <Mark className="w-1/2 -translate-y-[12%]" title="The C mark on the studio gradient" />
                </div>
                <div className="relative grid aspect-square min-w-0 place-items-center p-10">
                    <div className="relative w-[46%]">
                        <div className="absolute -inset-[30%] border border-dashed border-orange/60" />
                        <div className="absolute -inset-[30%] grid grid-cols-[30%_1fr_30%] grid-rows-[30%_1fr_30%] opacity-60">
                            <span className="col-start-2 row-start-1 grid place-items-center text-[12px] text-cream-3">0.3</span>
                            <span className="col-start-1 row-start-2 grid place-items-center text-[12px] text-cream-3">0.3</span>
                        </div>
                        <span className="relative block text-orange"><Mark className="w-full" title="Clear space around the C" /></span>
                    </div>
                </div>
            </div>
            <div className="hairgrid md:grid-cols-3">
                {[
                    ['On a dark ground', 'Orange on the footer’s #151515, 24px. On the white pages it is the same orange, 26px.'],
                    ['On the gradient', 'Orange, in the dark upper part of the home’s gradient.'],
                    ['Clear space', 'At least 0.3 of the mark’s height on every side.']
                ].map(([n, l]) => <div key={n} className="min-w-0 p-[var(--pad)]"><p className="brand text-[26px] text-cream">{n}</p><p className="text-[15px] text-cream-3">{l}</p></div>)}
            </div>
            <div className="mt-8 flex flex-wrap items-end gap-6 border border-line-dark p-[var(--pad)] text-orange">
                {[96, 64, 40, 24].map((s) => <div key={s} className="flex flex-col items-center gap-2"><span className="block" style={{ width: s, height: s }}><Mark className="block h-full w-full" title={`The C at ${s}px`} /></span><span className="mono-prompt text-[12px] text-cream-3">{s}px</span></div>)}
                <p className="min-w-[200px] flex-1 text-[15px] text-cream-2">Never smaller than 24px. Never outlined, stretched, recoloured or set on a picture. Where the name will not fit, the mark goes alone.</p>
            </div>
        </Section>
    );
}

function Imagery() {
    const pics = [['celio', 'Orange as the light, black as the room.'], ['sneakers', 'The product is the subject, exact.'], ['shein', 'People natural, lit warm.']];
    return (
        <Section id="imagery" n="09" title="Imagery" lede="Real products on real people, lit warm. Photos mix orange with black.">
            <div className="hairgrid md:grid-cols-3">
                {pics.map(([f, l]) => (
                    <figure key={f} className="min-w-0">
                        <img src={`/work/${f}.jpg`} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" />
                        <figcaption className="p-[var(--pad)] text-[15px] text-cream-2">{l}</figcaption>
                    </figure>
                ))}
            </div>
            <ul className="mt-8 hairgrid sm:grid-cols-2 xl:grid-cols-5">
                {[
                    ['Orange with black', 'An orange glow, rim light or prop in a dark room. Keep orange as the light, not the whole frame.'],
                    ['Real products, exactly as they are', 'The garment or object exact: its colour, cut, label and detail as made.'],
                    ['Only real marks', 'No text or logos made in a picture, unless the brand’s own mark was in the source.'],
                    ['Size and crop', 'At least 1600px wide. A card crops to 4:3 with a 10px radius; a case study’s picture runs the full width. Lazy-loaded below the fold.'],
                    ['Garments', 'The home’s garments are transparent loops; anywhere else they sit as stills on the soft fill.']
                ].map(([n, l]) => <li key={n} className="min-w-0 p-[var(--pad)]"><p className="brand text-[26px] text-cream">{n}</p><p className="text-[15px] text-cream-3">{l}</p></li>)}
            </ul>
        </Section>
    );
}

function Credits() {
    const a = 'text-cream underline decoration-orange decoration-1 underline-offset-4 hover:text-orange';
    return (
        <Section id="credits" n="10" title="Credits">
            <p className="max-w-[62ch] text-[17px] leading-relaxed text-cream-2">
                The home’s garments are our own, built and rendered in Blender. The repository still carries the three captured outfits the home once showed: captures by <a className={a} href="https://superspl.at/user/schindelar3d" target="_blank" rel="noopener">Christoph Schindelar</a>, used under <a className={a} href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> with their colours changed, on a stage built on the splat-fashion demo by Will Eastcott (MIT), with <a className={a} href="https://playcanvas.com" target="_blank" rel="noopener">PlayCanvas</a>. The nav’s icons are from Lucide (ISC).
            </p>
        </Section>
    );
}

export default function App() {
    const active = useActiveSection();
    return (
        <Shell current="/design-system" band={false}>
            {/* the pages went white (1 Dec 2026); this reference still wears its night look inside the white
                frame. What it says is current (data.js); a re-skin to white is still to do */}
            <div className="ds-night">
                <Hero />
                <div className="wrap lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
                    <ChipIndex active={active} />
                    <SideIndex active={active} />
                    <div className="min-w-0">
                        <Overview /><Voice /><Colour /><Type /><Motion /><Shapes /><Components /><MarkSection /><Imagery /><Credits />
                    </div>
                </div>
            </div>
        </Shell>
    );
}
