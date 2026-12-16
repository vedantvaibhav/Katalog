// The hero as a real-time 3D scene you can play with, after lusion.co (16 Dec 2026, the owner: "do
// exactly what Lusion does… pick one shape, do it nicely"). Lusion fills its box with one shape (a
// six-armed pipe joint) in three finishes, piled together and pushed round by the pointer. Ours is
// our own shape: the KTLG K (the logo's path, #mark in index.html), extruded thick with rounded edges,
// in glossy green, glossy ink and soft white. The products from every aisle that were here first
// (public/models/props/*.glb) are no longer loaded.
//
// Every K is a body: all are drawn towards a line across the middle of the box, so they gather into
// one pile that fills it, packed round the words (the headline and its buttons are a soft wall they
// are pushed out of, so the words stay readable); they knock into each other and tumble; the pointer is a big unseen ball
// that ploughs through the pile, carrying and spinning what it meets; a click throws everything near
// it outward. They come back together on their own. Nothing in the scene is laid out by hand.
//
// The words and buttons sit over the canvas (z-index). The scene sleeps while the hero is off
// screen, under a sheet or in a hidden tab. src/model.js uses src/home/props.js (the rendered loops)
// instead where there is no WebGL, and with reduced motion.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PHONE_QUERY } from './layout.js';

const FOV = 30, DIST = 14;
const STEP = 1 / 120;
/** How many, how big (a share of the box's height, or of its width if that is less), and the finishes' shares. */
const WIDE = { count: 38, h: 0.2, w: 0.15 };
const PHONE = { count: 22, h: 0.2, w: 0.25 };
const FINISHES = ['green', 'green', 'ink', 'white', 'green', 'white', 'ink'];
/** The pile: how hard each K is drawn in, and how quickly motion dies away. */
const PULL = 2.4, DRAG = 1.5, SPIN_DRAG = 0.9;
/** The pointer's ball: its radius (in K sizes), how quickly it follows the pointer, a click's push. */
const BALL = 1.15, FOLLOW = 18, CLICK = 9;
/** How firmly the words keep the Ks off them. */
const WALL = 120;

/** The K, extruded: about one unit across, its faces towards ±z. A box if the path is missing. */
function kGeometry() {
    const d = document.querySelector('#mark path')?.getAttribute('d');
    if (!d) return new THREE.BoxGeometry(1, 1, 0.42);
    const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
    const shapes = svg.paths.flatMap((p) => SVGLoader.createShapes(p));
    let geo = new THREE.ExtrudeGeometry(shapes, {
        depth: 170, curveSegments: 12,
        bevelEnabled: true, bevelThickness: 42, bevelSize: 16, bevelSegments: 5,
    });
    geo.center();
    geo.scale(1 / 600, -1 / 600, 1 / 600);   // SVG's y runs down
    geo = toCreasedNormals(geo, Math.PI / 4);
    geo.computeBoundingSphere();
    return geo;
}

const finish = {
    green: () => new THREE.MeshPhysicalMaterial({ color: '#22c55e', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }),
    ink: () => new THREE.MeshPhysicalMaterial({ color: '#161618', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }),
    white: () => new THREE.MeshPhysicalMaterial({ color: '#f4f4ef', roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
};

export function startHero3D({ hero }) {
    const box = hero.querySelector('.studio-box') || hero;
    const layer = hero.querySelector('.hero-props') || hero;
    layer.replaceChildren();
    layer.classList.add('is-3d');
    const phone = matchMedia(PHONE_QUERY);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone.matches ? 1.6 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Neutral keeps the green the brand's green (AgX turned it pastel)
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.className = 'hero-3d';
    layer.appendChild(canvas);

    const scene = new THREE.Scene();
    // the studio's own gradient (site.css --studio) behind the pile
    const grad = document.createElement('canvas');
    grad.width = 2; grad.height = 256;
    const gx = grad.getContext('2d');
    const lg = gx.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0, '#f0fac6'); lg.addColorStop(1, '#e2f59c');
    gx.fillStyle = lg; gx.fillRect(0, 0, 2, 256);
    const bgTex = new THREE.CanvasTexture(grad);
    bgTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTex;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 0.85;
    // one key light from the top left; the Ks shade each other (no floor, nothing under them)
    const key = new THREE.DirectionalLight('#ffffff', 2.4);
    key.position.set(-5, 8, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 6;
    scene.add(key, key.target, new THREE.HemisphereLight('#ffffff', '#cfe98a', 0.5));

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    camera.position.set(0, 0, DIST);

    const geo = kGeometry();
    const mats = { green: finish.green(), ink: finish.ink(), white: finish.white() };

    /** @type {{ mesh: THREE.Mesh, pos: THREE.Vector3, vel: THREE.Vector3, q: THREE.Quaternion, w: THREE.Vector3, rad: number, size: number, seed: number }[]} */
    let bodies = [];
    let W = 1, H = 1, size = 1;          // the world's width and height at z = 0, and a K's size
    let cfg = WIDE;
    // the words, as a rectangle in the world (half extents round the middle of it)
    const wall = { x: 0, y: 0, hx: 0, hy: 0 };
    const words = [hero.querySelector('.hero-line'), hero.querySelector('.hero-cta')].filter(Boolean);
    function measureWords() {
        const r = box.getBoundingClientRect();
        if (!words.length || !r.width) return;
        let l = Infinity, t = Infinity, rr = -Infinity, bb = -Infinity;
        for (const el of words) {
            const q = el.getBoundingClientRect();
            l = Math.min(l, q.left); t = Math.min(t, q.top); rr = Math.max(rr, q.right); bb = Math.max(bb, q.bottom);
        }
        const wx = (v) => ((v - r.left) / r.width - 0.5) * W, wy = (v) => (0.5 - (v - r.top) / r.height) * H;
        wall.x = (wx(l) + wx(rr)) / 2; wall.y = (wy(t) + wy(bb)) / 2;
        wall.hx = Math.abs(wx(rr) - wx(l)) / 2 * 0.94; wall.hy = Math.abs(wy(bb) - wy(t)) / 2 * 0.9;
    }

    function place() {
        const rect = box.getBoundingClientRect();
        const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
        renderer.setSize(w, h, false);
        canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        H = 2 * DIST * Math.tan((FOV * Math.PI) / 360);
        W = H * camera.aspect;
        size = Math.min(cfg.h * H, cfg.w * W);
        for (const b of bodies) { b.size = size * (0.85 + b.seed * 0.3); b.rad = b.size * 0.47; b.mesh.scale.setScalar(b.size); }
        // the light's shadow covers the whole box
        const sc = key.shadow.camera;
        sc.left = -W * 0.7; sc.right = W * 0.7; sc.top = H * 0.8; sc.bottom = -H * 0.8; sc.near = 1; sc.far = 40;
        sc.updateProjectionMatrix();
        measureWords();
    }

    function build() {
        for (const b of bodies) scene.remove(b.mesh);
        cfg = phone.matches ? PHONE : WIDE;
        bodies = Array.from({ length: cfg.count }, (_, i) => {
            const mesh = new THREE.Mesh(geo, mats[FINISHES[i % FINISHES.length]]);
            mesh.castShadow = mesh.receiveShadow = true;
            scene.add(mesh);
            const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
            return { mesh, pos: new THREE.Vector3(), vel: new THREE.Vector3(), q, w: new THREE.Vector3(), rad: 0.5, size: 1, seed: Math.random() };
        });
        place();
        // they fall in from round the edges and gather
        for (const b of bodies) {
            const a = Math.random() * Math.PI * 2;
            b.pos.set(Math.cos(a) * W * 0.75, Math.sin(a) * H * 0.9, (Math.random() - 0.5) * 3);
            b.vel.set(0, 0, 0);
            b.w.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
        }
    }

    // the pointer, on the z = 0 plane; the ball follows it, and fades in and out with it
    const ptr = { x: 0, y: 0, on: false, kick: false };
    const ball = { x: 0, y: 0, vx: 0, vy: 0, r: 0 };
    const toWorld = (cx, cy) => {
        const r = box.getBoundingClientRect();
        return [((cx - r.left) / r.width - 0.5) * W, (0.5 - (cy - r.top) / r.height) * H];
    };
    const move = (e) => {
        const [x, y] = toWorld(e.clientX, e.clientY);
        if (!ptr.on) { ball.x = x; ball.y = y; }
        ptr.x = x; ptr.y = y; ptr.on = true;
    };
    const leave = () => { ptr.on = false; };
    const down = (e) => { move(e); ptr.kick = true; };
    box.addEventListener('pointermove', move, { passive: true });
    box.addEventListener('pointerdown', down, { passive: true });
    box.addEventListener('pointerleave', leave);
    box.addEventListener('pointercancel', leave);

    const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), d = new THREE.Vector3();
    let clock = 0;

    function step(dt) {
        clock += dt;
        // the ball chases the pointer (so a jump of the pointer is a sweep, never a teleport)
        const k = 1 - Math.exp(-dt * FOLLOW);
        const nx = ball.x + (ptr.x - ball.x) * k, ny = ball.y + (ptr.y - ball.y) * k;
        ball.vx = (nx - ball.x) / dt; ball.vy = (ny - ball.y) / dt;
        ball.x = nx; ball.y = ny;
        ball.r += ((ptr.on ? size * BALL : 0) - ball.r) * (1 - Math.exp(-dt * 8));

        // the pile gathers on a line across the middle (long on a wide box, upright on a tall one)
        const ax = Math.max(0, W / 2 - H * 0.42), ay = Math.max(0, H / 2 - W * 0.42);
        const damp = Math.exp(-dt * DRAG), sdamp = Math.exp(-dt * SPIN_DRAG);
        for (const b of bodies) {
            const tx = THREE.MathUtils.clamp(b.pos.x, -ax, ax), ty = THREE.MathUtils.clamp(b.pos.y, -ay, ay);
            b.vel.x += (tx - b.pos.x) * PULL * dt;
            b.vel.y += (ty - b.pos.y) * PULL * dt;
            b.vel.z += (-b.pos.z * PULL * 1.6) * dt;
            // a slow stir, so the pile is never quite still
            b.w.x += Math.sin(clock * 0.31 + b.seed * 9) * 0.25 * dt;
            b.w.y += Math.cos(clock * 0.27 + b.seed * 7) * 0.25 * dt;
            b.vel.multiplyScalar(damp); b.w.multiplyScalar(sdamp);

            // the words: a soft wall, so a K pushed onto them slides back off
            if (wall.hx) {
                const px = b.pos.x - wall.x, py = b.pos.y - wall.y;
                const ox = wall.hx + b.rad - Math.abs(px), oy = wall.hy + b.rad - Math.abs(py);
                if (ox > 0 && oy > 0) {
                    // out by the nearer side (weighted, so it leaves sideways from a wide block)
                    if (ox * 0.6 < oy) b.vel.x += Math.sign(px || 1) * ox * WALL * dt;
                    else b.vel.y += Math.sign(py || 1) * oy * WALL * dt;
                }
            }

            // the ball: pushes out of its way, carries along at its own speed, spins what it meets
            if (ball.r > 0.01) {
                const dx = b.pos.x - ball.x, dy = b.pos.y - ball.y, dz = b.pos.z;
                const dist = Math.hypot(dx, dy, dz * 0.6), min = ball.r + b.rad;
                if (dist < min) {
                    const ux = dx / (dist || 1), uy = dy / (dist || 1);
                    const over = min - dist;
                    b.pos.x += ux * over * 0.5; b.pos.y += uy * over * 0.5;
                    const rel = (b.vel.x - ball.vx) * ux + (b.vel.y - ball.vy) * uy;
                    if (rel < 0) { b.vel.x -= rel * ux * 1.3; b.vel.y -= rel * uy * 1.3; }
                    b.vel.z += Math.sign(dz || 1) * over * 4;
                    b.w.x += (-ball.vy * 0.8 + uy * 2) * over * 2;
                    b.w.y += (ball.vx * 0.8 + ux * 2) * over * 2;
                    b.w.z += (ux * ball.vy - uy * ball.vx) * over * 0.6;
                }
                if (ptr.kick) {
                    const reach = size * 4;
                    if (dist < reach) {
                        const f = (1 - dist / reach) * CLICK;
                        const ux = dx / (dist || 1), uy = dy / (dist || 1);
                        b.vel.x += ux * f; b.vel.y += uy * f; b.vel.z += (Math.random() - 0.3) * f * 0.6;
                        b.w.x += (Math.random() - 0.5) * f * 2; b.w.y += (Math.random() - 0.5) * f * 2; b.w.z += (Math.random() - 0.5) * f;
                    }
                }
            }
        }
        ptr.kick = false;

        // they knock into each other (two passes, so the pile holds its shape)
        for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i < bodies.length; i++) {
                const a = bodies[i];
                for (let j = i + 1; j < bodies.length; j++) {
                    const b = bodies[j];
                    d.subVectors(b.pos, a.pos);
                    const min = a.rad + b.rad, d2 = d.lengthSq();
                    if (d2 >= min * min || d2 === 0) continue;
                    const dist = Math.sqrt(d2);
                    d.divideScalar(dist);
                    const over = (min - dist) * 0.5;
                    a.pos.addScaledVector(d, -over); b.pos.addScaledVector(d, over);
                    if (pass) continue;
                    const rel = tmpV.subVectors(b.vel, a.vel).dot(d);
                    if (rel < 0) {
                        const imp = -(1 + 0.3) * rel * 0.5;
                        a.vel.addScaledVector(d, -imp); b.vel.addScaledVector(d, imp);
                        // a glancing knock turns them
                        tmpV.subVectors(b.vel, a.vel);
                        tmpV.addScaledVector(d, -tmpV.dot(d));
                        const cx = d.y * tmpV.z - d.z * tmpV.y, cy = d.z * tmpV.x - d.x * tmpV.z, cz = d.x * tmpV.y - d.y * tmpV.x;
                        a.w.x += cx * 0.8; a.w.y += cy * 0.8; a.w.z += cz * 0.8;
                        b.w.x -= cx * 0.8; b.w.y -= cy * 0.8; b.w.z -= cz * 0.8;
                    }
                }
            }
        }
        for (const b of bodies) {
            b.pos.addScaledVector(b.vel, dt);
            // never far outside the box
            const lx = W / 2 + b.rad * 0.5, ly = H / 2 + b.rad * 0.5;
            if (Math.abs(b.pos.x) > lx) { b.pos.x = Math.sign(b.pos.x) * lx; b.vel.x *= -0.4; }
            if (Math.abs(b.pos.y) > ly) { b.pos.y = Math.sign(b.pos.y) * ly; b.vel.y *= -0.4; }
            const wl = b.w.length();
            if (wl > 12) { b.w.multiplyScalar(12 / wl); }
            if (wl > 1e-5) b.q.premultiply(tmpQ.setFromAxisAngle(tmpV.copy(b.w).normalize(), Math.min(wl, 12) * dt)).normalize();
        }
    }

    function draw() {
        for (const b of bodies) { b.mesh.position.copy(b.pos); b.mesh.quaternion.copy(b.q); }
        renderer.render(scene, camera);
    }

    // run only while it can be seen
    let raf = 0, last = 0, acc = 0, covered = false, inView = true;
    const frame = (t) => {
        raf = requestAnimationFrame(frame);
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
        last = t;
        acc += dt;
        while (acc >= STEP) { step(STEP); acc -= STEP; }
        draw();
    };
    const sync = () => {
        const run = inView && !covered && !document.hidden;
        if (run && !raf) { last = 0; raf = requestAnimationFrame(frame); }
        if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }).observe(box);
    document.addEventListener('visibilitychange', sync);
    new ResizeObserver(() => place()).observe(box);
    phone.addEventListener('change', build);

    build();
    sync();
    // the headline rises in: measure it again once it has
    setTimeout(measureWords, 1200);
    if (import.meta.env.DEV) window.__hero3d = { scene, renderer, bodies: () => bodies, ball };

    return {
        ready(onProgress) {
            onProgress?.(1);
            return new Promise((r) => requestAnimationFrame(() => { layer.classList.add('is-ready'); r(); }));
        },
        pause(c) { covered = !!c; sync(); },
    };
}
