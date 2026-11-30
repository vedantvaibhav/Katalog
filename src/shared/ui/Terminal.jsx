// Terminal: the studio's prompt, catalog@ktlg:~$, typing its commands one after another, each
// answered by a line in cream. Starts when scrolled to. Reduced motion: everything shown at once.
import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

const CSS = `@keyframes ui-caret{50%{opacity:0}}.ui-caret{animation:ui-caret 1s steps(1) infinite}`;

export function Terminal({ lines = [], prompt = 'catalog@ktlg:~$', speed = 38, className = '', title = 'catalog@ktlg', loop = false }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, amount: 0.4 });
    const reduced = useReducedMotion();
    const [step, setStep] = useState({ line: 0, chars: 0, out: false });

    useEffect(() => {
        if (reduced) { setStep({ line: lines.length, chars: 0, out: false }); return; }
        if (!inView) return;
        let cancel = false, timer;
        const run = (line, chars) => {
            if (cancel) return;
            if (line >= lines.length) { if (loop) timer = setTimeout(() => run(0, 0), 2600); return; }
            const cmd = lines[line].cmd;
            if (chars < cmd.length) {
                setStep({ line, chars: chars + 1, out: false });
                timer = setTimeout(() => run(line, chars + 1), speed + Math.random() * speed);
            } else {
                timer = setTimeout(() => { setStep({ line, chars, out: true }); timer = setTimeout(() => run(line + 1, 0), 700); }, 320);
            }
        };
        timer = setTimeout(() => run(0, 0), 400);
        return () => { cancel = true; clearTimeout(timer); };
    }, [inView, reduced, lines, speed, loop]);

    return (
        <div ref={ref} className={`mono-prompt relative overflow-hidden border border-line-dark bg-night-2/80 text-[13px] leading-relaxed backdrop-blur ${className}`} role="img" aria-label={lines.map((l) => `${prompt} ${l.cmd}. ${l.out || ''}`).join(' ')}>
            <style>{CSS}</style>
            <div aria-hidden="true" className="flex items-center justify-between border-b border-line-dark px-4 py-2 text-cream-3">
                <span className="flex gap-1.5"><i className="h-2 w-2 bg-orange" /><i className="h-2 w-2 bg-cream-3" /><i className="h-2 w-2 bg-cream-3" /></span>
                <span>{title}</span>
            </div>
            <div aria-hidden="true" className="space-y-1 px-4 py-3">
                {lines.map((l, i) => {
                    if (i > step.line) return null;
                    const done = i < step.line || reduced;
                    const typed = done ? l.cmd : l.cmd.slice(0, step.chars);
                    const showOut = done || (i === step.line && step.out);
                    const active = i === step.line && !done;
                    return (
                        <div key={i}>
                            <div className="break-words"><span className="text-orange">{prompt}</span> <span className="text-cream">{typed}</span>{active && !step.out && <span className="ui-caret ml-0.5 inline-block h-[1em] w-[0.55em] translate-y-[2px] bg-orange" />}</div>
                            {showOut && l.out && <div className="break-words text-cream-2">{l.out}</div>}
                        </div>
                    );
                })}
                {(step.line >= lines.length || reduced) && <div><span className="text-orange">{prompt}</span> <span className="ui-caret inline-block h-[1em] w-[0.55em] translate-y-[2px] bg-orange" /></div>}
            </div>
        </div>
    );
}
export default Terminal;
