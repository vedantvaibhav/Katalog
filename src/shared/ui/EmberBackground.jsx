// EmberBackground: the studio after dark. Night above, the studio gradient glowing in from below
// like embers, and sparks drifting up through it. One canvas, sized to its parent, paused when
// off screen. Reduced motion: one still frame with the glow and a scatter of sparks.
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

const STOPS = [[0, '#1f0504'], [0.38, '#1f0504'], [0.66, '#8f0f08'], [0.86, '#cc330a'], [1, '#eb6312']];

export function EmberBackground({ className = '', density = 1, intensity = 1, children }) {
    const wrap = useRef(null);
    const cv = useRef(null);
    const reduced = useReducedMotion();

    useEffect(() => {
        const canvas = cv.current, host = wrap.current;
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0, dpr = 1, raf = 0, visible = true, sparks = [], t0 = performance.now();

        const spawn = (anywhere) => ({
            x: Math.random() * w,
            y: anywhere ? Math.random() * h : h + Math.random() * 40,
            r: 0.5 + Math.random() * 1.8,
            vy: 12 + Math.random() * 38,
            sway: 8 + Math.random() * 26,
            ph: Math.random() * Math.PI * 2,
            life: 0.45 + Math.random() * 0.55,
            hue: Math.random()
        });
        const resize = () => {
            const r = host.getBoundingClientRect();
            dpr = Math.min(2, window.devicePixelRatio || 1);
            w = Math.max(1, r.width); h = Math.max(1, r.height);
            canvas.width = w * dpr; canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.round(Math.min(140, (w * h) / 9000) * density);
            sparks = Array.from({ length: n }, () => spawn(true));
            if (reduced) draw(0, 0);
        };
        const glow = (t) => {
            ctx.fillStyle = '#1f0504';
            ctx.fillRect(0, 0, w, h);
            const g = ctx.createLinearGradient(0, 0, 0, h);
            STOPS.forEach(([o, c]) => g.addColorStop(o, c));
            ctx.globalAlpha = 0.55 * intensity;
            ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
            // the breathing ember bed: two wide radial glows rising from below
            const breathe = 0.85 + Math.sin(t * 0.0006) * 0.15;
            [[0.3, 0.7], [0.72, 1]].forEach(([fx, s], i) => {
                const cx = w * (fx + Math.sin(t * 0.00018 + i * 2) * 0.06);
                const rg = ctx.createRadialGradient(cx, h * 1.08, 0, cx, h * 1.08, Math.max(w, h) * 0.75 * s);
                rg.addColorStop(0, `rgba(255,120,40,${0.55 * breathe * intensity})`);
                rg.addColorStop(0.35, `rgba(204,51,10,${0.35 * breathe * intensity})`);
                rg.addColorStop(1, 'rgba(31,5,4,0)');
                ctx.globalAlpha = 1; ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
            });
            // the night sinking back in at the top
            const top = ctx.createLinearGradient(0, 0, 0, h * 0.55);
            top.addColorStop(0, 'rgba(31,5,4,.95)'); top.addColorStop(1, 'rgba(31,5,4,0)');
            ctx.fillStyle = top; ctx.fillRect(0, 0, w, h);
        };
        const draw = (t, dt) => {
            glow(t);
            ctx.globalCompositeOperation = 'lighter';
            for (const s of sparks) {
                s.y -= s.vy * dt; s.ph += dt * 1.4;
                if (s.y < -10) Object.assign(s, spawn(false));
                const x = s.x + Math.sin(s.ph) * s.sway;
                const fade = Math.max(0, Math.min(1, s.y / h)) ** 0.8 * s.life;
                const flick = 0.7 + Math.sin(t * 0.01 + s.ph * 5) * 0.3;
                const a = fade * flick;
                const col = s.hue > 0.7 ? '255,210,160' : s.hue > 0.3 ? '255,138,61' : '255,91,15';
                const rad = s.r * 4;
                const sg = ctx.createRadialGradient(x, s.y, 0, x, s.y, rad);
                sg.addColorStop(0, `rgba(${col},${a})`); sg.addColorStop(1, `rgba(${col},0)`);
                ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, s.y, rad, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalCompositeOperation = 'source-over';
        };
        let last = performance.now();
        const loop = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            if (visible) draw(now - t0, dt);
            raf = requestAnimationFrame(loop);
        };
        const ro = new ResizeObserver(resize); ro.observe(host);
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);
        resize();
        if (!reduced) raf = requestAnimationFrame(loop);
        return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
    }, [reduced, density, intensity]);

    return (
        <div ref={wrap} className={`relative isolate overflow-hidden bg-night ${className}`}>
            <canvas ref={cv} aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" />
            {children}
        </div>
    );
}
export default EmberBackground;
