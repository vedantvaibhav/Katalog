// Small pieces: number ticker, sparkles, the Wrapped shapes and the radial emotion map.
import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { FEELINGS } from './profile.js';

export function NumberTicker({ value, duration = 1.4, format = (v) => Math.round(v).toLocaleString('en-US'), className = '' }) {
    const ref = useRef(null);
    const reduce = useReducedMotion();
    const from = useRef(0);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (reduce) { el.textContent = format(value); from.current = value; return; }
        const ctl = animate(from.current, value, { duration, ease: [0.19, 1, 0.22, 1], onUpdate: (v) => { el.textContent = format(v); } });
        from.current = value;
        return () => ctl.stop();
    }, [value]);
    return <span ref={ref} className={`tabular-nums ${className}`}>{format(reduce ? value : 0)}</span>;
}

const STAR = 'M5 0 L6.2 3.8 L10 5 L6.2 6.2 L5 10 L3.8 6.2 L0 5 L3.8 3.8 Z';
export function Sparkles({ count = 14, color = '#ffb07a', seed = 3 }) {
    const [pts] = useState(() => {
        let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
        return Array.from({ length: count }, () => ({ x: r() * 100, y: r() * 100, d: r() * 2.4, sc: 0.6 + r() * 1.6 }));
    });
    return (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {pts.map((p, i) => (
                <svg key={i} viewBox="0 0 10 10" className="spark" style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.d}s`, width: 10 * p.sc, height: 10 * p.sc }}>
                    <path d={STAR} fill={color} />
                </svg>
            ))}
        </div>
    );
}

// Wrapped shapes: bursts, rings, half-moons, waves
export function Burst({ className = '', color = '#ff5b0f', points = 16, inner = 0.62 }) {
    const pts = [];
    for (let i = 0; i < points * 2; i++) {
        const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 50 * inner : 50;
        pts.push(`${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`);
    }
    return <svg viewBox="0 0 100 100" className={className} aria-hidden="true"><polygon points={pts.join(' ')} fill={color} /></svg>;
}
export function Rings({ className = '', color = '#ff5b0f', n = 5 }) {
    return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="none">
            {Array.from({ length: n }, (_, i) => <circle key={i} cx="50" cy="50" r={48 - i * (40 / n)} stroke={color} strokeWidth="1.4" opacity={1 - i * 0.12} />)}
        </svg>
    );
}
export function HalfMoon({ className = '', color = '#ff5b0f' }) {
    return <svg viewBox="0 0 100 50" className={className} aria-hidden="true"><path d="M0 50 A50 50 0 0 1 100 50 Z" fill={color} /></svg>;
}
export function Wave({ className = '', color = '#ff5b0f', amp = 10, n = 3 }) {
    let d = 'M0 30';
    for (let i = 0; i < n * 2; i++) { const x0 = (i * 100) / (n * 2), x1 = ((i + 1) * 100) / (n * 2); d += ` Q${(x0 + x1) / 2} ${i % 2 ? 30 + amp : 30 - amp} ${x1} 30`; }
    d += ' L100 60 L0 60 Z';
    return <svg viewBox="0 0 100 60" preserveAspectRatio="none" className={className} aria-hidden="true"><path d={d} fill={color} /></svg>;
}

// Radial emotion map: six spokes, today's shape, and the feeling wanted glowing. `tone`: 'dark'
// on the story cards, 'light' on the white page (Geist labels, ink hairlines).
export function EmotionMap({ scores, want, size = 300, animateIn = true, tone = 'dark' }) {
    const light = tone === 'light';
    const hair = light ? 'rgba(20,20,20,.12)' : 'rgba(246,239,230,.14)';
    const reduce = useReducedMotion();
    const [t, setT] = useState(animateIn && !reduce ? 0 : 1);
    useEffect(() => {
        if (!animateIn || reduce) return;
        const c = animate(0, 1, { duration: light ? 0.6 : 1.6, ease: light ? [0.2, 0.7, 0.1, 1] : [0.19, 1, 0.22, 1], onUpdate: setT });
        return () => c.stop();
    }, []);
    const R = 40, cx = 50, cy = 50;
    const pt = (i, r) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    const poly = FEELINGS.map((f, i) => pt(i, R * scores[f] * t).join(',')).join(' ');
    const wi = FEELINGS.indexOf(want);
    const [wx, wy] = pt(wi, R);
    return (
        <svg viewBox="-8 -8 116 116" width={size} height={size} role="img" aria-label={`Emotion map. ${FEELINGS.map((f) => `${f} ${Math.round(scores[f] * 100)}`).join(', ')}. You want ${want}.`} className="max-w-full">
            <defs>
                <radialGradient id="em-fill" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#ff8a3d" stopOpacity=".9" /><stop offset="100%" stopColor="#cc330a" stopOpacity=".55" /></radialGradient>
                <radialGradient id="em-want"><stop offset="0%" stopColor="#ffb07a" /><stop offset="100%" stopColor="#ff5b0f" stopOpacity="0" /></radialGradient>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((k) => <circle key={k} cx={cx} cy={cy} r={R * k} fill="none" stroke={hair} strokeWidth=".35" />)}
            {FEELINGS.map((f, i) => { const [x, y] = pt(i, R); return <line key={f} x1={cx} y1={cy} x2={x} y2={y} stroke={hair} strokeWidth=".35" />; })}
            <circle cx={wx} cy={wy} r={9} fill="url(#em-want)" opacity={0.9} />
            <polygon points={poly} fill="url(#em-fill)" fillOpacity={light ? 0.75 : 1} stroke="#ff5b0f" strokeWidth=".8" strokeLinejoin="round" />
            {FEELINGS.map((f, i) => {
                const [x, y] = pt(i, R + 8.5);
                return light
                    ? <text key={f} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontFamily="Geist, sans-serif" fontSize="4.6" fill={f === want ? '#141414' : '#8a8a8a'} fontWeight={f === want ? 500 : 400}>{f}</text>
                    : <text key={f} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontFamily="Bebas Neue, sans-serif" fontSize="6.4" fill={f === want ? '#ff8a3d' : 'rgba(246,239,230,.75)'} letterSpacing=".2">{f.toUpperCase()}</text>;
            })}
        </svg>
    );
}
