// /loop: how catalog@ktlg turns one product into unlimited autonomous cataloging loops.
// Hero (orbit) → the pitch, lit word by word → the four moves, pinned → a loop simulator →
// proof → close.
import { useRef, useState } from 'react';
import { MotionConfig, motion, useScroll, useTransform } from 'framer-motion';
import { Shell } from '../shared/Shell.jsx';
import { PITCH, ENGINES } from '../shared/copy.js';
import { Hero } from './Hero.jsx';
import { Moves } from './Moves.jsx';
import { Simulator } from './Simulator.jsx';
import { Proof, Close } from './End.jsx';
import { CursorGlow, useLenis } from './fx.jsx';
import './loop.css';

function Word({ w, i, n, p }) {
    const o = useTransform(p, [i / n, (i + 1) / n], [0.14, 1]);
    const accent = /sales|eyeballs|loops|outcomes|refresh|drop|hundred|convert/i.test(w);
    return <motion.span style={{ opacity: o }} className={accent ? 'text-orange' : undefined}>{w} </motion.span>;
}

function Pitch() {
    const ref = useRef(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 55%'] });
    const words = PITCH.split(' ');
    return (
        <section ref={ref} className="wrap relative py-[var(--gap)]" aria-label="What we do">
            <p className="sr-only">{PITCH}</p>
            <p aria-hidden="true" className="brand max-w-[22ch] text-[clamp(40px,10.5vw,112px)] leading-[.9] md:max-w-[26ch]">
                {words.map((w, i) => <Word key={i} w={w} i={i} n={words.length} p={scrollYProgress} />)}
            </p>
            <div className="hairgrid mt-10 sm:grid-cols-2">
                {ENGINES.map((e) => (
                    <div key={e.name} className="p-5 md:p-6">
                        <p className="brand text-[32px] text-cream md:text-[40px]">{e.name}</p>
                        <p className="mt-1 text-[14px] text-cream-2">{e.line}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}

export default function App() {
    useLenis();
    const [goal, setGoal] = useState(0.3);
    return (
        <MotionConfig reducedMotion="user">
            <Shell current="/loop">
                <CursorGlow />
                <Hero />
                <Pitch />
                <Moves goal={goal} setGoal={setGoal} />
                <Simulator goal={goal} />
                <Proof />
                <Close />
            </Shell>
        </MotionConfig>
    );
}
