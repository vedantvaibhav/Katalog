// The hero: a box full of products you can play with, after lusion.co's first screen (16 Dec 2026,
// the owner: "reverse engineer the first part… their whole physics of playing around… make a bunch
// of products… keep the text outside like Lusion"). The words sit above the box (index.html
// .hero-head); the box is only for playing.
//
// What Lusion's pile does, and so this one: every piece is a real rigid body (Rapier) that collides
// by its own shape (a convex hull of its model), so pieces roll over and tumble off each other; there
// is no gravity, only a pull towards the middle of the box (here a line across it, the box being
// wide), so they gather into one heap that is never quite still; the pointer is a solid ball that
// moves with the pointer and shoves through the heap with real contacts; a click throws everything
// near it outward. Thin walls in front and behind keep the heap shallow and out of the camera.
//
// The pieces are the eight products modelled in Blender (gen/props/build_props.py --glb;
// public/models/props/<slug>.glb, one mesh each, Y up, centred, longest side 1), several of each.
// src/model.js uses src/home/props.js (the rendered loops) instead where there is no WebGL, and with
// reduced motion. The scene sleeps while the box is off screen, under a sheet or in a hidden tab.

import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PHONE_QUERY } from './layout.js';

/** The products, and each one's size beside the others (the models are all one unit long). */
const PRODUCTS = {
    headphones: 0.92, phone: 0.9, protein: 0.6, serum: 0.8,
    watch: 0.8, perfume: 0.68, lipstick: 0.72, ring: 0.6,
};
const SLUGS = Object.keys(PRODUCTS);
/** How many of each, and how big a unit is (a share of the box's height, or of its width if less). */
const WIDE = { each: 6, h: 0.44, w: 0.17 };
const PHONE = { each: 3, h: 0.36, w: 0.55 };

const FOV = 30, VIEW_H = 10;              // the box is always VIEW_H world units tall
const DIST = VIEW_H / 2 / Math.tan((FOV * Math.PI) / 360);
const STEP = 1 / 60;
/** The heap: the pull to the middle (per second², per unit away), and how quickly motion dies. */
const PULL = 3.2, PULL_Z = 6, DAMP = 1.1, SPIN_DAMP = 0.9;
/** The pointer's ball: its radius (in units), how closely it follows; a click's throw. */
const BALL = 0.85, FOLLOW = 22, THROW = 9;

export async function startHero3D({ hero, base }) {
    const box = hero.querySelector('.studio-box') || hero;
    const layer = hero.querySelector('.hero-props') || hero;
    layer.replaceChildren();
    layer.classList.add('is-3d');
    const phone = matchMedia(PHONE_QUERY);
    const loaded = Promise.all([
        RAPIER.init(),
        ...SLUGS.map((s) => new GLTFLoader().loadAsync(`${base}models/props/${s}.glb`).then((g) => g.scene).catch(() => null)),
    ]);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone.matches ? 1.6 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = !phone.matches;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.className = 'hero-3d';
    layer.appendChild(canvas);

    const scene = new THREE.Scene();
    // the studio's own gradient (site.css --studio) behind the heap; glass refracts it
    const grad = document.createElement('canvas');
    grad.width = 2; grad.height = 256;
    const gx = grad.getContext('2d');
    const lg = gx.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0, '#f0fac6'); lg.addColorStop(1, '#e2f59c');
    gx.fillStyle = lg; gx.fillRect(0, 0, 2, 256);
    const bgTex = new THREE.CanvasTexture(grad);
    bgTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTex;
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 0.9;
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(-6, 9, 12);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    key.shadow.radius = 5;
    scene.add(key, key.target, new THREE.HemisphereLight('#ffffff', '#cfe98a', 0.5));

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
    camera.position.set(0, 0, DIST);

    let W = VIEW_H, unit = 1;
    function size() {
        const r = box.getBoundingClientRect();
        const w = Math.max(1, r.width), h = Math.max(1, r.height);
        renderer.setSize(w, h, false);
        canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        W = VIEW_H * camera.aspect;
        const sc = key.shadow.camera;
        sc.left = -W * 0.6; sc.right = W * 0.6; sc.top = VIEW_H * 0.7; sc.bottom = -VIEW_H * 0.7; sc.near = 1; sc.far = 60;
        sc.updateProjectionMatrix();
    }
    size();

    // ---- the models, and a hull for each (in the model's own unit space)
    const [, ...scenes] = await loaded;
    const kinds = SLUGS.map((slug, i) => {
        const src = scenes[i];
        if (!src) return null;
        src.traverse((o) => {
            if (!o.isMesh) return;
            o.castShadow = o.receiveShadow = true;
            for (const mt of [].concat(o.material)) {
                if (!(mt.transmission > 0)) continue;
                // glass that draws cleanly in real time: front faces only, thin; liquids inside solid
                mt.side = THREE.FrontSide;
                mt.thickness = Math.min(mt.thickness ?? 0, 0.25);
                if (/juice|oil|liquid/i.test(mt.name)) { mt.transmission = 0; mt.roughness = 0.12; mt.clearcoat = 1; }
            }
        });
        // centre it, and collect up to a few hundred of its points for the hull
        src.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(src);
        src.position.sub(bb.getCenter(new THREE.Vector3()));
        src.updateMatrixWorld(true);
        const pts = [];
        const v = new THREE.Vector3();
        src.traverse((o) => {
            if (!o.isMesh) return;
            const pos = o.geometry.attributes.position;
            const stride = Math.max(1, Math.floor(pos.count / 300));
            for (let k = 0; k < pos.count; k += stride) { v.fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z); }
        });
        const half = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
        return { slug, src, pts: new Float32Array(pts), half, k: PRODUCTS[slug] };
    }).filter(Boolean);

    // ---- the world
    const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    world.timestep = STEP;
    /** @type {{ mesh: THREE.Object3D, rb: any }[]} */
    let bodies = [];
    let walls = [];
    const ballRb = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0, 50));
    let ballCol = null;

    function build() {
        for (const b of bodies) { scene.remove(b.mesh); world.removeRigidBody(b.rb); }
        for (const w of walls) world.removeRigidBody(w);
        if (ballCol) world.removeCollider(ballCol, false);
        bodies = []; walls = [];
        const cfg = phone.matches ? PHONE : WIDE;
        unit = Math.min(cfg.h * VIEW_H, cfg.w * W);
        ballCol = world.createCollider(RAPIER.ColliderDesc.ball(unit * BALL).setRestitution(0.1).setFriction(0.4), ballRb);
        // the walls in front and behind (the heap stays a little over a unit deep)
        for (const z of [-1, 1]) {
            const rb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, 0, z * (unit * 1.35 + 0.5)));
            world.createCollider(RAPIER.ColliderDesc.cuboid(200, 200, 0.5).setFriction(0.1), rb);
            walls.push(rb);
        }
        const list = [];
        for (let n = 0; n < cfg.each; n++) for (const kind of kinds) list.push(kind);
        list.sort(() => Math.random() - 0.5);
        for (const kind of list) {
            const s = unit * kind.k * (0.92 + Math.random() * 0.16);
            const a = Math.random() * Math.PI * 2;
            const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
            const rb = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
                .setTranslation(Math.cos(a) * W * 0.7, Math.sin(a) * VIEW_H * 0.8, (Math.random() - 0.5) * unit)
                .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
                .setLinearDamping(DAMP).setAngularDamping(SPIN_DAMP).setCanSleep(false).setCcdEnabled(true));
            const pts = kind.pts.map((p) => p * s);
            const hull = RAPIER.ColliderDesc.convexHull(pts) || RAPIER.ColliderDesc.cuboid(kind.half.x * s, kind.half.y * s, kind.half.z * s);
            world.createCollider(hull.setRestitution(0.25).setFriction(0.5).setDensity(1), rb);
            const mesh = new THREE.Group();
            mesh.add(kind.src.clone(true));
            mesh.scale.setScalar(s);
            scene.add(mesh);
            bodies.push({ mesh, rb });
        }
    }
    build();

    // ---- the pointer
    const ptr = { x: 0, y: 0, on: false, kick: false };
    const ball = { x: 0, y: 0, z: 50 };
    const toWorld = (cx, cy) => {
        const r = box.getBoundingClientRect();
        return [((cx - r.left) / r.width - 0.5) * W, (0.5 - (cy - r.top) / r.height) * VIEW_H];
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

    function step() {
        // the ball follows the pointer (a jump is a sweep); it goes away out of the box with none
        const k = 1 - Math.exp(-STEP * FOLLOW);
        ball.x += (ptr.x - ball.x) * k; ball.y += (ptr.y - ball.y) * k;
        ball.z = ptr.on ? 0 : 50;
        ballRb.setNextKinematicTranslation({ x: ball.x, y: ball.y, z: ball.z });

        const ax = Math.max(0, W / 2 - VIEW_H * 0.5), ay = Math.max(0, VIEW_H / 2 - W * 0.5);
        for (const b of bodies) {
            const p = b.rb.translation(), m = b.rb.mass();
            const tx = Math.min(ax, Math.max(-ax, p.x)), ty = Math.min(ay, Math.max(-ay, p.y));
            b.rb.applyImpulse({ x: (tx - p.x) * PULL * m * STEP, y: (ty - p.y) * PULL * m * STEP, z: -p.z * PULL_Z * m * STEP }, true);
            if (ptr.kick) {
                const dx = p.x - ptr.x, dy = p.y - ptr.y, dist = Math.hypot(dx, dy), reach = unit * 3.2;
                if (dist < reach) {
                    const f = (1 - dist / reach) * THROW * m;
                    b.rb.applyImpulse({ x: (dx / (dist || 1)) * f, y: (dy / (dist || 1)) * f, z: (Math.random() - 0.4) * f * 0.4 }, true);
                    b.rb.applyTorqueImpulse({ x: (Math.random() - 0.5) * f * unit, y: (Math.random() - 0.5) * f * unit, z: (Math.random() - 0.5) * f * unit * 0.5 }, true);
                }
            }
        }
        ptr.kick = false;
        world.step();
    }

    function draw() {
        for (const b of bodies) {
            const p = b.rb.translation(), q = b.rb.rotation();
            b.mesh.position.set(p.x, p.y, p.z);
            b.mesh.quaternion.set(q.x, q.y, q.z, q.w);
        }
        renderer.render(scene, camera);
    }

    // ---- run only while it can be seen
    let raf = 0, last = 0, acc = 0, covered = false, inView = true;
    const frame = (t) => {
        raf = requestAnimationFrame(frame);
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
        last = t;
        acc += dt;
        let n = 0;
        while (acc >= STEP && n < 3) { step(); acc -= STEP; n++; }
        if (n === 3) acc = 0;
        draw();
    };
    const sync = () => {
        const run = inView && !covered && !document.hidden;
        if (run && !raf) { last = 0; raf = requestAnimationFrame(frame); }
        if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }).observe(box);
    document.addEventListener('visibilitychange', sync);
    let lastUnit = unit;
    new ResizeObserver(() => {
        size();
        const cfg = phone.matches ? PHONE : WIDE;
        const u = Math.min(cfg.h * VIEW_H, cfg.w * W);
        if (Math.abs(u - lastUnit) / lastUnit > 0.15) { lastUnit = u; build(); }
    }).observe(box);
    phone.addEventListener('change', () => { renderer.shadowMap.enabled = !phone.matches; lastUnit = unit; build(); });

    sync();
    if (import.meta.env.DEV) window.__hero3d = { scene, renderer, world, bodies: () => bodies, ball };

    return {
        ready(onProgress) {
            onProgress?.(1);
            return new Promise((r) => requestAnimationFrame(() => { layer.classList.add('is-ready'); r(); }));
        },
        pause(c) { covered = !!c; sync(); },
    };
}
