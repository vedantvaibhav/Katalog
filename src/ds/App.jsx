// /design-system: catalog@ktlg, the design system. A living reference built from the same tokens
// and the same UI kit (src/shared/ui) the night pages use. Replaces the static page that
// gen/build-ds.py used to write.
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
import { RULES, VOICE, DAY, NIGHT, EMBER, SCALE, CURVES } from './data.js';
import { Section, SideIndex, ChipIndex, useActiveSection, Swatch, CodeLine, CurveCard, TypeTester, CopyRules } from './parts.jsx';

const IMPORT = (names) => `import { ${names} } from '../shared/ui/index.js';`;

const TERMINAL = [
    { cmd: 'ktlg loop --product "your product" --goal "more sales"', out: 'Deconstructed into one outcome. Building the loop.' },
    { cmd: 'ktlg run --batch next', out: 'Made in Sloosh. Two AI QC layers, then a human check.' },
    { cmd: 'ktlg test --all', out: 'Several hundred image tests at once. The Warehouse remembers the winner.' }
];

function At() { return <span className="text-orange">@</span>; }

function Hero() {
    return (
        <EmberBackground className="-mt-16 flex min-h-[92svh] items-end">
            <div className="wrap w-full pb-12 pt-32 md:pb-16">
                <p className="font-serif text-[clamp(22px,3vw,34px)] italic leading-tight text-cream-2">catalog<At />ktlg, the design system</p>
                <h1 className="brand mt-3 text-[clamp(88px,min(25vw,32svh),360px)] leading-[.8] text-cream">
                    <ScrambleText text="Design" className="block" duration={1100} />
                    <span className="block"><ScrambleText text="system" duration={1300} /><span className="dot">.</span></span>
                </h1>
                <div className="mt-10 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,460px)] md:items-end">
                    <div>
                        <p className="max-w-[46ch] text-[17px] leading-relaxed text-cream-2">The colours, lettering, motion, shapes and pieces every catalog<At />ktlg page is made of. The pages read the same tokens and the same kit, so what you see here is what ships.</p>
                        <div className="mt-6 flex flex-wrap gap-3">
                            <MagneticButton href="#components">See the kit</MagneticButton>
                            <CopyRules className="btn-ghost" />
                        </div>
                    </div>
                    <Terminal lines={[{ cmd: 'open design-system', out: 'Tokens, type, motion, shapes, components, mark.' }]} />
                </div>
            </div>
        </EmberBackground>
    );
}

function Overview() {
    return (
        <Section id="overview" n="01" title="Overview" lede="Two moods, one brand. Day is the home in its studio gradient; night is every other page, the studio after dark. The bones stay the same in both.">
            <ol className="hairgrid sm:grid-cols-2 xl:grid-cols-3">
                {RULES.map(([k, v], i) => (
                    <li key={k} className="relative min-w-0 p-[var(--pad)]">
                        <p className="mono-prompt text-[12px] text-orange">{String(i + 1).padStart(2, '0')}</p>
                        <p className="brand mt-2 text-[30px] text-cream">{k}</p>
                        <p className="mt-1 text-[14px] leading-relaxed text-cream-2">{v}</p>
                    </li>
                ))}
                <li className="flex min-w-0 flex-col justify-end gap-3 p-[var(--pad)]">
                    <p className="text-[14px] text-cream-2">Hand the rules to a person or an agent.</p>
                    <CopyRules className="btn w-full px-3 text-[19px]" />
                </li>
            </ol>
            <div className="mt-8 hairgrid sm:grid-cols-2">
                {[
                    ['src/shared/ui/', 'The kit: every component on this page, one file each'],
                    ['tailwind.config.js', 'Night tokens: colours, faces, curves, the studio gradient'],
                    ['src/shared/tokens.css', 'The night pages’ base, .brand, .hairgrid, .btn, the grain'],
                    ['src/site.css', 'Day tokens and the home’s every style'],
                    ['src/shared/copy.js', 'The name, the positioning and the four moves'],
                    ['public/brand/katalog-mark.svg', 'The K']
                ].map(([f, l]) => (
                    <div key={f} className="min-w-0 p-[var(--pad)]">
                        <p className="mono-prompt break-words text-[13px] text-cream">{f}</p>
                        <p className="mt-1 text-[14px] text-cream-3">{l}</p>
                    </div>
                ))}
            </div>
        </Section>
    );
}

function Voice() {
    return (
        <Section id="voice" n="02" title="Name and voice" lede="Lower case, one word, the @ in orange. Set in Geist beside the mark in the top bar, in Bebas when it is the headline.">
            <div className="hairgrid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="flex min-w-0 flex-col justify-between gap-6 p-[var(--pad)]">
                    <p className="break-words font-sans text-[clamp(36px,5vw,64px)] font-medium leading-none tracking-tight text-cream">catalog<At />ktlg</p>
                    <p className="text-[14px] text-cream-3">In running text: catalog@ktlg, all lower case, never split across two lines.</p>
                </div>
                <div className="flex min-w-0 flex-col justify-between gap-6 p-[var(--pad)]">
                    <p className="brand text-[clamp(52px,6.5vw,104px)] text-cream">catalog<At />ktlg</p>
                    <p className="text-[14px] text-cream-3">As a headline, in Bebas capitals, as in the footer.</p>
                </div>
            </div>
            <div className="mt-8 border border-line-dark p-[var(--pad)] md:p-10">
                <p className="mb-4 text-[13px] text-cream-3">The positioning, from src/shared/copy.js</p>
                <SplitReveal text={PITCH} className="max-w-[34ch] text-[clamp(22px,3.2vw,40px)] leading-[1.2] text-cream" stagger={0.025} />
            </div>
            <ol className="mt-8 hairgrid sm:grid-cols-2 xl:grid-cols-4">
                {LOOP.map((l) => (
                    <li key={l.key} className="min-w-0 p-[var(--pad)]">
                        <p className="mono-prompt text-[12px] text-orange">{l.n}</p>
                        <p className="brand mt-2 text-[30px] text-cream">{l.title}</p>
                        <p className="mt-1 text-[14px] text-cream-2">{l.line}</p>
                    </li>
                ))}
            </ol>
            <div className="mt-8 hairgrid">
                {VOICE.map((v) => (
                    <div key={v[1]} className="grid min-w-0 gap-3 p-[var(--pad)] sm:grid-cols-2">
                        <p className="text-[16px] text-cream"><span className="brand mr-2 text-[20px] text-orange">Say</span>{v[1]}</p>
                        <p className="text-[16px] text-cream-3"><span className="brand mr-2 text-[20px] text-cream-3">Never</span>{v[3]}</p>
                    </div>
                ))}
            </div>
            <p className="mt-6 max-w-[60ch] text-[15px] text-cream-2">Frame everything forward: what a brand can test next, where it has room to grow. Say each idea in our own words, with the number from the case study it belongs to. <span className="font-serif text-[18px] italic text-cream">Say it once, plainly.</span></p>
        </Section>
    );
}

function Colour() {
    return (
        <Section id="colour" n="03" title="Colour" lede="Orange, the studio gradient, and the two grounds it lights: white by day, night after dark. Click a swatch to copy its value.">
            <h3 className="brand mb-4 text-[34px] text-cream">Night <span className="font-sans text-[14px] normal-case tracking-normal text-cream-3">tailwind.config.js</span></h3>
            <div className="hairgrid grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
                {NIGHT.map(([n, t, v, u]) => <Swatch key={t} name={n} token={t} value={v} use={u} />)}
            </div>
            <h3 className="brand mb-4 mt-10 text-[34px] text-cream">Day <span className="font-sans text-[14px] normal-case tracking-normal text-cream-3">src/site.css</span></h3>
            <div className="grid grid-cols-2 gap-px border border-[#e4e2dc] bg-[#e4e2dc] md:grid-cols-3 xl:grid-cols-5">
                {DAY.map(([n, t, v, u]) => <Swatch key={t} name={n} token={t} value={v} use={u} day />)}
            </div>
            <h3 className="brand mb-4 mt-10 text-[34px] text-cream">The studio <span className="font-sans text-[14px] normal-case tracking-normal text-cream-3">--studio · bg-studio · ember-1…4</span></h3>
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
            <p className="mt-4 max-w-[60ch] text-[14px] text-cream-3">Dark at the top, orange at the foot, never yellow. The same four stops are in src/stage.js, where the 3D studio draws them. At night the gradient is the glow from below.</p>
        </Section>
    );
}

function Type() {
    return (
        <Section id="type" n="04" title="Typography" lede="A tall, narrow display face for what you read first, a quiet sans for everything after, and a serif italic for the moment of mystery.">
            <div className="hairgrid md:grid-cols-3">
                <div className="min-w-0 p-[var(--pad)]"><p className="brand text-[120px] leading-[.85] text-cream">Aa</p><p className="brand mt-4 text-[28px] text-cream">Bebas Neue</p><p className="text-[14px] text-cream-3">400, always capitals. Headings, nav, names, buttons.</p></div>
                <div className="min-w-0 p-[var(--pad)]"><p className="text-[120px] font-medium leading-[.85] tracking-tight text-cream">Aa</p><p className="brand mt-4 text-[28px] text-cream">Geist</p><p className="text-[14px] text-cream-3">300 to 700. Copy, labels, fields, the prompt.</p></div>
                <div className="min-w-0 p-[var(--pad)]"><p className="font-serif text-[120px] italic leading-[.85] text-orange-glow">Aa</p><p className="brand mt-4 text-[28px] text-cream">Instrument Serif</p><p className="text-[14px] text-cream-3">Italic. A word or a phrase, never a paragraph.</p></div>
            </div>
            <div className="mt-8 hairgrid">
                {SCALE.map(([role, face, size, cls, f, px]) => (
                    <div key={role} className="grid min-w-0 items-baseline gap-2 p-[var(--pad)] md:grid-cols-[minmax(0,1fr)_220px]">
                        <p className={`min-w-0 truncate text-cream ${f === 'display' ? 'brand' : f === 'serif' ? 'font-serif italic' : ''}`} style={{ fontSize: px }}>{role}{f === 'display' && px > 36 ? <span className="dot">.</span> : null}</p>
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
    const [k, setK] = useState(0);
    return (
        <Section id="motion" n="05" title="Motion" lede="Slow and luminous. Things rise out of the dark, fade, and glow; nothing bounces. Every move has a still version for reduced motion.">
            <div className="hairgrid sm:grid-cols-2 lg:grid-cols-3">
                {CURVES.map(([n, c, d, u]) => <CurveCard key={n} name={n} curve={c} dur={d} use={u} />)}
            </div>
            <div className="mt-8 hairgrid md:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-4 p-[var(--pad)]">
                    <p className="brand text-[30px] text-cream">The reveal</p>
                    <SplitReveal key={k} text="Every word rises out of a hairline." className="brand text-[clamp(40px,6vw,72px)] text-cream" />
                    <p className="text-[14px] text-cream-3">Words rise on --rise, 60ms apart, from a little blur. Headings and ledes, once, as they are scrolled to.</p>
                    <button type="button" className="btn-ghost self-start py-2 text-[20px]" onClick={() => setK((x) => x + 1)}>Play again</button>
                </div>
                <div className="relative flex min-h-[260px] min-w-0 flex-col justify-between gap-4 p-[var(--pad)]">
                    <BorderBeam duration={5} />
                    <p className="brand text-[30px] text-cream">The beam</p>
                    <p className="font-serif text-[clamp(28px,4vw,44px)] italic leading-tight text-cream">A light travelling the hairline, to say <span className="text-orange-glow">this one is live.</span></p>
                    <p className="text-[14px] text-cream-3">One beam per view, on the thing that is working right now: a running loop, a batch in QC.</p>
                </div>
            </div>
            <p className="mt-6 max-w-[60ch] text-[14px] text-cream-3">The home keeps its own two waves: a page coming up over the studio (wave-in) and lifting away, slightly springy, going home (wave-out, written by gen/wave-out.py). Everything else there fades.</p>
        </Section>
    );
}

const SHAPES = [
    ['Burst', Burst, 'Energy, a launch, a new drop.'],
    ['Ring', Ring, 'The loop: round and round, learning.'],
    ['Half moon', HalfMoon, 'Night, the studio after dark.'],
    ['Wave', Wave, 'Signal: tests running, results coming in.'],
    ['Flower', Flower, 'Variants: one product, many pictures.']
];
function Shapes() {
    return (
        <Section id="shapes" n="06" title="Shapes" lede="Five shapes, in orange or cream, as SVG in currentColor. Big, cropped by their cell, one or two to a view.">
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
                <p className="text-[14px] text-cream-3">{line}</p>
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
                <p className="mt-1 text-[14px] leading-snug text-cream">{l.line}</p>
            </div>
        </div>
    );
}

function Components() {
    const chip = (t) => <span className="brand whitespace-nowrap border border-line-dark bg-night px-2 pb-0.5 pt-1 text-[15px] text-cream-2">{t}</span>;
    return (
        <Section id="components" n="07" title="Components" lede="The kit, live. React, Tailwind and framer-motion, one file each in src/shared/ui/. Every one is safe with reduced motion.">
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
                                <p className="text-[14px] text-cream-2">{e.line}</p>
                            </SpotlightCard>
                        ))}
                    </div>
                </Demo>
                <Demo name="BorderBeam" line="A light that travels the border of its parent.">
                    <div className="relative border border-line-dark p-5">
                        <BorderBeam duration={4} />
                        <p className="brand text-[34px] text-cream">Quality check</p>
                        <p className="text-[14px] text-cream-2">Two AI QC layers, then a human check.</p>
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
                        <MagneticButton href="/#/contact">Get in touch</MagneticButton>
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
        <Section id="mark" n="08" title="Mark" lede="The K, the owner’s, always in orange. On its own for now; the name in Bricolage Grotesque is kept for later.">
            <div className="hairgrid md:grid-cols-3">
                <div className="grid aspect-square min-w-0 place-items-center p-10 text-orange"><Mark className="w-1/2" title="The K mark on night" /></div>
                <div className="grid aspect-square min-w-0 place-items-center bg-studio p-10 text-orange" style={{ background: 'linear-gradient(180deg,#1f0504 0%,#8f0f08 45%,#cc330a 80%,#eb6312 100%)' }}>
                    <Mark className="w-1/2 -translate-y-[12%]" title="The K mark on the studio gradient" />
                </div>
                <div className="relative grid aspect-square min-w-0 place-items-center p-10">
                    <div className="relative w-[46%]">
                        <div className="absolute -inset-[30%] border border-dashed border-orange/60" />
                        <div className="absolute -inset-[30%] grid grid-cols-[30%_1fr_30%] grid-rows-[30%_1fr_30%] opacity-60">
                            <span className="col-start-2 row-start-1 grid place-items-center text-[11px] text-cream-3">0.3</span>
                            <span className="col-start-1 row-start-2 grid place-items-center text-[11px] text-cream-3">0.3</span>
                        </div>
                        <span className="relative block text-orange"><Mark className="w-full" title="Clear space around the K" /></span>
                    </div>
                </div>
            </div>
            <div className="hairgrid md:grid-cols-3">
                {[
                    ['On night', 'Orange on #0b0403: the everyday.'],
                    ['On the gradient', 'Orange, in the dark upper part of the gradient.'],
                    ['Clear space', 'At least 0.3 of the mark’s height on every side.']
                ].map(([n, l]) => <div key={n} className="min-w-0 p-[var(--pad)]"><p className="brand text-[26px] text-cream">{n}</p><p className="text-[14px] text-cream-3">{l}</p></div>)}
            </div>
            <div className="mt-8 flex flex-wrap items-end gap-6 border border-line-dark p-[var(--pad)] text-orange">
                {[96, 64, 40, 24].map((s) => <div key={s} className="flex flex-col items-center gap-2"><span className="block" style={{ width: s, height: s }}><Mark className="block h-full w-full" title={`The K at ${s}px`} /></span><span className="mono-prompt text-[11px] text-cream-3">{s}px</span></div>)}
                <p className="min-w-[200px] flex-1 text-[14px] text-cream-2">Never smaller than 24px. Never outlined, stretched, recoloured or set on a picture. Where the name will not fit, the mark goes alone.</p>
            </div>
        </Section>
    );
}

function Imagery() {
    const pics = [['celio', 'Orange as the light, black as the room.'], ['sneakers', 'The product is the subject, exact.'], ['shein', 'People natural, lit warm.']];
    return (
        <Section id="imagery" n="09" title="Imagery" lede="Real products on real people, lit warm. Pictures mix orange with black.">
            <div className="hairgrid md:grid-cols-3">
                {pics.map(([f, l]) => (
                    <figure key={f} className="min-w-0">
                        <img src={`/work/${f}.jpg`} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" />
                        <figcaption className="p-[var(--pad)] text-[14px] text-cream-2">{l}</figcaption>
                    </figure>
                ))}
            </div>
            <ul className="mt-8 hairgrid sm:grid-cols-2">
                {[
                    ['Orange with black', 'An orange glow, rim light or prop in a dark room. Keep orange as the light, not the whole frame.'],
                    ['Real products, exactly as they are', 'The garment or object exact: its colour, cut, label and detail as made.'],
                    ['Only real marks', 'No text or logos made in a picture, unless the brand’s own mark was in the source.'],
                    ['Size', '3:2, at least 1600px wide. Lazy-loaded below the fold.']
                ].map(([n, l]) => <li key={n} className="min-w-0 p-[var(--pad)]"><p className="brand text-[26px] text-cream">{n}</p><p className="text-[14px] text-cream-3">{l}</p></li>)}
            </ul>
        </Section>
    );
}

function Credits() {
    const a = 'text-cream underline decoration-orange decoration-1 underline-offset-4 hover:text-orange';
    return (
        <Section id="credits" n="10" title="Credits">
            <p className="max-w-[62ch] text-[17px] leading-relaxed text-cream-2">
                The three outfits on the home page are captures by <a className={a} href="https://superspl.at/user/schindelar3d" target="_blank" rel="noopener">Christoph Schindelar</a>, used under <a className={a} href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> with their colours changed. The stage is built on the splat-fashion demo by Will Eastcott (MIT), with <a className={a} href="https://playcanvas.com" target="_blank" rel="noopener">PlayCanvas</a>.
            </p>
        </Section>
    );
}

export default function App() {
    const active = useActiveSection();
    return (
        <Shell current="/design-system">
            <Hero />
            <div className="wrap lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
                <ChipIndex active={active} />
                <SideIndex active={active} />
                <div className="min-w-0">
                    <Overview /><Voice /><Colour /><Type /><Motion /><Shapes /><Components /><MarkSection /><Imagery /><Credits />
                </div>
            </div>
        </Shell>
    );
}
