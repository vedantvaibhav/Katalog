// The hero as a real-time 3D scene you can play with (16 Dec 2026, the owner, after lusion.co: "the
// element here, like the 3D thing, and then I can play around it"). The products from every aisle,
// modelled in Blender (gen/props/; public/models/props/<slug>.glb), float in the lime studio round
// the headline. Each is a body on a spring to its own place: the pointer (or a finger) shoves the
// ones it passes and spins them, a click shoves harder, they knock into each other, and they come
// back. Until a model's GLB arrives (or if it is missing) a stand-in built here from primitives
// takes its place.
//
// The words sit over the canvas (z-index), as Lusion's do over its cluster. Nothing casts a shadow
// (a flat studio, the owner). The scene sleeps while the hero is off screen, under a sheet or in a
// hidden tab. src/model.js uses src/home/props.js (the rendered loops) instead where there is no
// WebGL, and with reduced motion.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PHONE_QUERY } from './layout.js';

// where each product lives, as a share of the box (x across, y down), its size as a share of the
// box's height, how near it is (z, + towards you) and how it is turned at rest (degrees: x, y, z).
// The middle is left for the words and buttons.
const WIDE = [
    { slug: 'headphones', x: 0.85, y: 0.25, s: 0.36, z: 0.3, r: [10, -25, 14] },
    { slug: 'perfume', x: 0.11, y: 0.24, s: 0.33, z: 0.2, r: [6, 22, -10] },
    { slug: 'protein', x: 0.18, y: 0.76, s: 0.33, z: 0.35, r: [12, -18, 8] },
    { slug: 'serum', x: 0.82, y: 0.76, s: 0.33, z: 0.3, r: [8, 25, -12] },
    { slug: 'ring', x: 0.33, y: 0.11, s: 0.2, z: -0.2, r: [60, 10, 20] },
    { slug: 'watch', x: 0.67, y: 0.1, s: 0.24, z: -0.1, r: [-14, 28, -18] },
    { slug: 'lipstick', x: 0.035, y: 0.56, s: 0.3, z: -0.35, r: [0, 0, -28] },
    { slug: 'phone', x: 0.965, y: 0.52, s: 0.34, z: -0.3, r: [6, -30, 14] },
    { slug: 'ring', x: 0.56, y: 0.93, s: 0.15, z: 0.5, r: [-50, 30, -10] },
    { slug: 'lipstick', x: 0.4, y: 0.92, s: 0.2, z: 0.25, r: [0, 30, 62] },
    { slug: 'perfume', x: 0.68, y: 0.88, s: 0.19, z: -0.25, r: [10, -30, 18] },
    { slug: 'serum', x: 0.5, y: 0.07, s: 0.17, z: -0.4, r: [0, 0, 34] },
];
const PHONE = [
    { slug: 'perfume', x: 0.17, y: 0.13, s: 0.2, z: 0.2, r: [6, 22, -12] },
    { slug: 'ring', x: 0.5, y: 0.08, s: 0.13, z: -0.2, r: [60, 10, 20] },
    { slug: 'headphones', x: 0.84, y: 0.15, s: 0.2, z: 0.3, r: [10, -25, 14] },
    { slug: 'lipstick', x: 0.1, y: 0.63, s: 0.15, z: -0.3, r: [0, 0, -28] },
    { slug: 'serum', x: 0.9, y: 0.68, s: 0.17, z: 0.2, r: [8, 25, -12] },
    { slug: 'protein', x: 0.16, y: 0.87, s: 0.2, z: 0.3, r: [12, -18, 8] },
    { slug: 'watch', x: 0.5, y: 0.93, s: 0.15, z: -0.1, r: [-14, 28, -18] },
    { slug: 'phone', x: 0.85, y: 0.89, s: 0.2, z: -0.2, r: [6, -30, 14] },
];

const FOV = 30, DIST = 12;
/** The springs: how hard a product is pulled home, and how quickly motion dies away. */
const PULL = 7.5, DRAG = 2.6, SPIN_DRAG = 1.6, TURN_HOME = 2.2;
/** The pointer: how far round it a product feels it (world units, plus the product's own size) and how hard. */
const REACH = 1.3, SHOVE = 95, CARRY = 11, CLICK = 11;
const STEP = 1 / 120;

const lin = (hex) => new THREE.Color(hex);
const mats = {
    ink: () => new THREE.MeshPhysicalMaterial({ color: lin('#17171a'), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 }),
    cream: () => new THREE.MeshPhysicalMaterial({ color: lin('#f3f1ec'), roughness: 0.45, clearcoat: 0.4 }),
    green: () => new THREE.MeshPhysicalMaterial({ color: lin('#22c55e'), roughness: 0.35, clearcoat: 0.6 }),
    lime: () => new THREE.MeshPhysicalMaterial({ color: lin('#c8f25a'), roughness: 0.4 }),
    gold: () => new THREE.MeshPhysicalMaterial({ color: lin('#f1c46a'), metalness: 1, roughness: 0.22 }),
    steel: () => new THREE.MeshPhysicalMaterial({ color: lin('#d3d6da'), metalness: 1, roughness: 0.18 }),
    lilac: () => new THREE.MeshPhysicalMaterial({ color: lin('#c9bbff'), roughness: 0.3, clearcoat: 0.8 }),
    pad: () => new THREE.MeshPhysicalMaterial({ color: lin('#2b2733'), roughness: 0.75, sheen: 0.6, sheenColor: lin('#6a6080') }),
    glass: (tint) => new THREE.MeshPhysicalMaterial({ color: lin(tint), roughness: 0.04, transmission: 1, thickness: 0.6, ior: 1.5, clearcoat: 1 }),
    red: () => new THREE.MeshPhysicalMaterial({ color: lin('#b3122f'), roughness: 0.3, clearcoat: 0.5 }),
    leather: () => new THREE.MeshPhysicalMaterial({ color: lin('#8b5a3a'), roughness: 0.6, sheen: 0.4 }),
    gem: () => new THREE.MeshPhysicalMaterial({ color: lin('#ffffff'), roughness: 0, transmission: 1, thickness: 0.4, ior: 2.4, dispersion: 4 }),
    screen: () => new THREE.MeshPhysicalMaterial({ color: lin('#fbfbf8'), roughness: 0.2, emissive: lin('#ffffff'), emissiveIntensity: 0.25, clearcoat: 1 }),
};

/** A stand-in for a product, from primitives (about 1 unit tall), until its GLB arrives. */
function standIn(slug) {
    const g = new THREE.Group();
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
    };
    const cyl = (r, h, n = 48) => new THREE.CylinderGeometry(r, r, h, n);
    if (slug === 'perfume') {
        add(new RoundedBoxGeometry(0.62, 0.62, 0.34, 6, 0.08), mats.glass('#f7c8d4'), 0, -0.1);
        add(new RoundedBoxGeometry(0.46, 0.44, 0.2, 4, 0.06), new THREE.MeshPhysicalMaterial({ color: lin('#ef8fab'), roughness: 0.1, transmission: 0.6, thickness: 0.3 }), 0, -0.13);
        add(cyl(0.07, 0.08), mats.gold(), 0, 0.25);
        add(new RoundedBoxGeometry(0.3, 0.26, 0.3, 4, 0.05), mats.ink(), 0, 0.41);
    } else if (slug === 'protein') {
        add(cyl(0.36, 0.62), mats.cream(), 0, -0.06);
        add(cyl(0.364, 0.3), mats.green(), 0, -0.08);
        add(cyl(0.366, 0.05), mats.lime(), 0, 0.01);
        add(cyl(0.385, 0.13), mats.ink(), 0, 0.3);
    } else if (slug === 'lipstick') {
        add(cyl(0.13, 0.46), mats.ink(), 0, -0.25);
        add(cyl(0.12, 0.17), mats.gold(), 0, 0.06);
        const b = add(cyl(0.095, 0.3), mats.red(), 0, 0.28);
        const p = b.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + p.getX(i) * 0.9 - 0.02);
        b.geometry.computeVertexNormals();
    } else if (slug === 'headphones') {
        add(new THREE.TorusGeometry(0.44, 0.05, 20, 64, Math.PI), mats.lilac(), 0, 0.02);
        for (const s of [-1, 1]) {
            add(cyl(0.17, 0.13), mats.lilac(), s * 0.44, -0.14, 0, 0, 0, Math.PI / 2);
            add(new THREE.TorusGeometry(0.12, 0.055, 16, 40), mats.pad(), s * 0.36, -0.14, 0, 0, Math.PI / 2, 0);
        }
    } else if (slug === 'watch') {
        add(cyl(0.23, 0.08), mats.steel(), 0, 0, 0, Math.PI / 2);
        add(cyl(0.2, 0.085), mats.cream(), 0, 0, 0.002, Math.PI / 2);
        add(new THREE.BoxGeometry(0.012, 0.13, 0.01), mats.ink(), 0, 0.055, 0.05);
        add(new THREE.BoxGeometry(0.012, 0.09, 0.01), mats.ink(), 0.03, -0.02, 0.05, 0, 0, -1);
        for (const s of [-1, 1]) add(new RoundedBoxGeometry(0.22, 0.4, 0.04, 3, 0.015), mats.leather(), 0, s * 0.4, -0.03, s * 0.24, 0, 0);
    } else if (slug === 'ring') {
        add(new THREE.TorusGeometry(0.3, 0.055, 24, 80), mats.gold());
        add(new THREE.OctahedronGeometry(0.13, 0), mats.gem(), 0, 0.42, 0, 0, Math.PI / 4, 0).scale.set(1, 0.8, 1);
        add(cyl(0.08, 0.08, 16), mats.gold(), 0, 0.33);
    } else if (slug === 'serum') {
        add(cyl(0.17, 0.44), mats.glass('#c06a22'), 0, -0.12);
        add(cyl(0.172, 0.2), mats.cream(), 0, -0.14);
        add(cyl(0.085, 0.12), mats.ink(), 0, 0.15);
        add(new THREE.SphereGeometry(0.08, 24, 16), new THREE.MeshPhysicalMaterial({ color: lin('#262626'), roughness: 0.6 }), 0, 0.29).scale.set(1, 1.5, 1);
    } else if (slug === 'phone') {
        add(new RoundedBoxGeometry(0.46, 0.92, 0.05, 6, 0.06), mats.ink());
        add(new RoundedBoxGeometry(0.42, 0.88, 0.02, 4, 0.05), mats.screen(), 0, 0, 0.02);
        add(new RoundedBoxGeometry(0.16, 0.16, 0.02, 3, 0.03), new THREE.MeshPhysicalMaterial({ color: lin('#22c55e'), emissive: lin('#22c55e'), emissiveIntensity: 0.3 }), 0, 0.02, 0.032);
        add(new RoundedBoxGeometry(0.3, 0.07, 0.02, 3, 0.03), mats.ink(), 0, -0.33, 0.032);
    }
    return g;
}

/** Scales a model so its longest side is 1 and centres it, so every product is sized the same way. */
function normalise(obj) {
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const k = 1 / Math.max(size.x, size.y, size.z);
    const holder = new THREE.Group();
    obj.position.sub(mid);
    holder.add(obj);
    holder.scale.setScalar(k);
    const wrap = new THREE.Group();
    wrap.add(holder);
    return wrap;
}

/**
 * @param {{ hero: HTMLElement, base: string }} opts
 * @returns {{ ready(onProgress?: (p: number) => void): Promise<void>, pause(covered: boolean): void }}
 */
export function startHero3D({ hero, base }) {
    const box = hero.querySelector('.studio-box') || hero;
    const layer = hero.querySelector('.hero-props') || hero;
    layer.replaceChildren();
    layer.classList.add('is-3d');
    const phone = matchMedia(PHONE_QUERY);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone.matches ? 1.6 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor('#e9f7b2', 1);
    const canvas = renderer.domElement;
    canvas.className = 'hero-3d';
    layer.appendChild(canvas);

    const scene = new THREE.Scene();
    // the studio's own gradient (site.css --studio) as the scene's background, so glass refracts the
    // lime behind it rather than nothing (a transparent canvas turned the perfume's glass white)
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
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.9;
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(-4, 6, 8);
    scene.add(key, new THREE.HemisphereLight('#ffffff', '#d8f08a', 0.6));

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    camera.position.set(0, 0, DIST);

    // the models: one load per product, shared by every copy
    const loader = new GLTFLoader();
    const cache = new Map();
    const models = (slug) => {
        if (!cache.has(slug)) {
            cache.set(slug, loader.loadAsync(`${base}models/props/${slug}.glb`)
                .then((g) => g.scene)
                .catch(() => null));
        }
        return cache.get(slug);
    };

    /** @type {{ spot: any, obj: THREE.Group, home: THREE.Vector3, rest: THREE.Quaternion, pos: THREE.Vector3, vel: THREE.Vector3, q: THREE.Quaternion, w: THREE.Vector3, rad: number, size: number, phase: number }[]} */
    let bodies = [];
    let W = 1, H = 1;          // the world's width and height at z = 0
    let spots = [];

    function place() {
        const rect = box.getBoundingClientRect();
        const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
        renderer.setSize(w, h, false);
        canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        H = 2 * DIST * Math.tan((FOV * Math.PI) / 360);
        W = H * camera.aspect;
        for (const b of bodies) home(b);
    }

    function home(b) {
        const { x, y, s, z } = b.spot;
        // sized by the box's height, but never wider than its share of a narrow box
        b.size = Math.min(s * H, s * W * (phone.matches ? 1.3 : 0.56));
        b.obj.scale.setScalar(b.size);
        b.rad = b.size * 0.46;
        b.home.set((x - 0.5) * W, (0.5 - y) * H, z * 1.6);
    }

    function build() {
        for (const b of bodies) scene.remove(b.obj);
        spots = phone.matches ? PHONE : WIDE;
        bodies = spots.map((spot, i) => {
            const obj = new THREE.Group();
            const inner = normalise(standIn(spot.slug));
            obj.add(inner);
            models(spot.slug).then((m) => {
                if (!m) return;
                obj.remove(inner);
                const copy = m.clone(true);
                // glass that draws cleanly in real time
                copy.traverse((o) => {
                    const ms = o.material ? [].concat(o.material) : [];
                    for (const mt of ms) {
                        if (!(mt.transmission > 0)) continue;
                        // glass is drawn front side only (back faces speckle its edges black), and a
                        // liquid inside it is solid: three's glass shows only solid things through it
                        mt.side = THREE.FrontSide;
                        mt.thickness = Math.min(mt.thickness ?? 0, 0.25);
                        if (/juice|oil|liquid/i.test(mt.name)) { mt.transmission = 0; mt.roughness = 0.12; mt.clearcoat = 1; }
                    }
                });
                obj.add(normalise(copy));
            });
            scene.add(obj);
            const rest = new THREE.Quaternion().setFromEuler(new THREE.Euler(...spot.r.map((d) => (d * Math.PI) / 180)));
            const b = { spot, obj, home: new THREE.Vector3(), rest, pos: new THREE.Vector3(), vel: new THREE.Vector3(), q: rest.clone(), w: new THREE.Vector3(), rad: 0.5, size: 1, phase: i * 1.7 };
            return b;
        });
        place();
        // they arrive from a little further out, and settle in
        for (const b of bodies) {
            b.pos.copy(b.home).multiplyScalar(1.25);
            b.pos.z -= 2;
            b.vel.set(0, 0, 0);
            b.w.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
        }
    }

    // the pointer, on the z = 0 plane, and how fast it is going
    const ptr = { x: 0, y: 0, vx: 0, vy: 0, on: false, t: 0, kick: 0 };
    const toWorld = (cx, cy) => {
        const r = box.getBoundingClientRect();
        return [((cx - r.left) / r.width - 0.5) * W, (0.5 - (cy - r.top) / r.height) * H];
    };
    const move = (e) => {
        const [x, y] = toWorld(e.clientX, e.clientY);
        const now = performance.now() / 1000;
        if (ptr.on) {
            const dt = Math.max(0.008, now - ptr.t);
            ptr.vx = ptr.vx * 0.5 + ((x - ptr.x) / dt) * 0.5;
            ptr.vy = ptr.vy * 0.5 + ((y - ptr.y) / dt) * 0.5;
        }
        ptr.x = x; ptr.y = y; ptr.t = now; ptr.on = true;
    };
    const leave = () => { ptr.on = false; ptr.vx = ptr.vy = 0; };
    const down = (e) => { move(e); ptr.kick = 1; };
    box.addEventListener('pointermove', move, { passive: true });
    box.addEventListener('pointerdown', down, { passive: true });
    box.addEventListener('pointerleave', leave);
    box.addEventListener('pointercancel', leave);

    const tmpQ = new THREE.Quaternion(), inv = new THREE.Quaternion(), tmpV = new THREE.Vector3(), d = new THREE.Vector3();
    let clock = 0;

    function step(dt) {
        clock += dt;
        const sp = Math.hypot(ptr.vx, ptr.vy);
        for (const b of bodies) {
            // home, drifting gently
            const hx = b.home.x + Math.sin(clock * 0.6 + b.phase) * 0.06 * b.size;
            const hy = b.home.y + Math.cos(clock * 0.5 + b.phase * 1.3) * 0.1 * b.size;
            b.vel.x += ((hx - b.pos.x) * PULL - b.vel.x * DRAG) * dt;
            b.vel.y += ((hy - b.pos.y) * PULL - b.vel.y * DRAG) * dt;
            b.vel.z += ((b.home.z - b.pos.z) * PULL - b.vel.z * DRAG) * dt;
            // the pointer clears a space round itself, carries along what it sweeps through (at its own
            // speed, as a hand would) and spins it; a click sends everything near it flying outward
            if (ptr.on) {
                const dx = b.pos.x - ptr.x, dy = b.pos.y - ptr.y;
                const dist = Math.hypot(dx, dy), reach = REACH + b.rad;
                const nx = dx / (dist || 1), ny = dy / (dist || 1);
                if (dist < reach) {
                    const f = (1 - dist / reach) ** 1.5;
                    const k = Math.min(1, dt * CARRY) * f;
                    b.vel.x += nx * SHOVE * f * dt + (ptr.vx - b.vel.x) * k;
                    b.vel.y += ny * SHOVE * f * dt + (ptr.vy - b.vel.y) * k;
                    b.vel.z += SHOVE * 0.2 * f * dt;
                    b.w.x += (-ptr.vy * 1.4 + ny * 3) * f * dt * 4;
                    b.w.y += (ptr.vx * 1.4 + nx * 3) * f * dt * 4;
                    b.w.z += (nx * ptr.vy - ny * ptr.vx) * f * dt * 1.5;
                }
                if (ptr.kick && dist < reach * 2.2) {
                    const f = 1 - dist / (reach * 2.2);
                    b.vel.x += nx * CLICK * f; b.vel.y += ny * CLICK * f; b.vel.z += CLICK * 0.4 * f;
                    b.w.x += (Math.random() - 0.5) * 14 * f; b.w.y += (Math.random() - 0.5) * 14 * f;
                }
            }
            // turning back to how it rests, slowly
            tmpQ.copy(b.rest).multiply(inv.copy(b.q).invert());
            if (tmpQ.w < 0) { tmpQ.x *= -1; tmpQ.y *= -1; tmpQ.z *= -1; tmpQ.w *= -1; }
            const ang = 2 * Math.acos(Math.min(1, tmpQ.w)), s = Math.sqrt(Math.max(1e-9, 1 - tmpQ.w * tmpQ.w));
            b.w.x += ((tmpQ.x / s) * ang * TURN_HOME - b.w.x * SPIN_DRAG) * dt;
            b.w.y += ((tmpQ.y / s) * ang * TURN_HOME - b.w.y * SPIN_DRAG) * dt;
            b.w.z += ((tmpQ.z / s) * ang * TURN_HOME - b.w.z * SPIN_DRAG) * dt;
        }
        ptr.kick = 0;
        ptr.vx *= Math.exp(-dt * 6); ptr.vy *= Math.exp(-dt * 6);
        // they knock into each other
        for (let i = 0; i < bodies.length; i++) {
            const a = bodies[i];
            for (let j = i + 1; j < bodies.length; j++) {
                const b = bodies[j];
                d.subVectors(b.pos, a.pos);
                const dist = d.length(), min = a.rad + b.rad;
                if (dist >= min || dist === 0) continue;
                d.divideScalar(dist);
                const over = (min - dist) * 0.5;
                a.pos.addScaledVector(d, -over); b.pos.addScaledVector(d, over);
                const rel = tmpV.subVectors(b.vel, a.vel).dot(d);
                if (rel < 0) {
                    const imp = -(1 + 0.45) * rel * 0.5;
                    a.vel.addScaledVector(d, -imp); b.vel.addScaledVector(d, imp);
                    a.w.x += d.y * imp * 2; a.w.y -= d.x * imp * 2;
                    b.w.x -= d.y * imp * 2; b.w.y += d.x * imp * 2;
                }
            }
        }
        for (const b of bodies) {
            b.pos.addScaledVector(b.vel, dt);
            const wl = b.w.length();
            if (wl > 1e-5) b.q.premultiply(tmpQ.setFromAxisAngle(tmpV.copy(b.w).divideScalar(wl), wl * dt)).normalize();
        }
    }

    function draw() {
        for (const b of bodies) { b.obj.position.copy(b.pos); b.obj.quaternion.copy(b.q); }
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
    if (import.meta.env.DEV) window.__hero3d = { scene, renderer, bodies: () => bodies };

    return {
        // the splash waits for the models (or 3.5s at most)
        ready(onProgress) {
            const slugs = [...new Set(spots.map((s) => s.slug))];
            let done = 0;
            const all = slugs.map((s) => models(s).then(() => { done++; onProgress?.(done / slugs.length); }));
            return Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, 3500))]).then(() => {
                layer.classList.add('is-ready');
            });
        },
        pause(c) { covered = !!c; sync(); },
    };
}
