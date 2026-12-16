// The hero lab (lab.html, dev only, 16 Dec 2026). The owner found the box of 48 products "not working
// out at all" and still read as fashion; three other ways to say "every aisle" with 3D, side by side:
//   A  one stage, every aisle: one product turning on a stage, a new aisle every few seconds, the
//      line's word following it ("Your skincare store…")
//   B  takes on any product: three product pages fanned out, the same product on three takes; the
//      winner rises and ships; the next aisle flips in
//   C  the aisle ring: one product from every aisle on a turning stand, each with its aisle's name
// The products are the eight Blender models the hero already uses (public/models/props/*.glb).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const AISLES = [
    { slug: 'serum', aisle: 'Skincare', name: 'Vitamin C serum', price: '$38', k: 1 },
    { slug: 'protein', aisle: 'Protein', name: 'Whey isolate', price: '$49', k: 0.86 },
    { slug: 'ring', aisle: 'Jewellery', name: 'Solitaire ring', price: '$240', k: 0.9 },
    { slug: 'headphones', aisle: 'Audio', name: 'Studio headphones', price: '$199', k: 1.05 },
    { slug: 'perfume', aisle: 'Fragrance', name: 'Eau de parfum', price: '$96', k: 0.95 },
    { slug: 'watch', aisle: 'Watches', name: 'Field watch', price: '$180', k: 1 },
    { slug: 'lipstick', aisle: 'Beauty', name: 'Satin lipstick', price: '$24', k: 0.9 },
    { slug: 'phone', aisle: 'Tech', name: 'Smartphone', price: '$799', k: 1 },
];
const PANELS = ['#dcecbf', '#e4dcff', '#cfe2ff', '#fbf0a4', '#ffd6ec'];
const ease = (t) => 1 - Math.pow(1 - t, 3);
const back = (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const clamp01 = (t) => Math.min(1, Math.max(0, t));

// ---- the models, centred on their own middle, sitting on y = 0 (bottom) as `foot`
const loader = new GLTFLoader();
const MODELS = Promise.all(AISLES.map((a) => loader.loadAsync(`/models/props/${a.slug}.glb`).then((g) => {
    const src = g.scene;
    src.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        for (const mt of [].concat(o.material)) {
            if (!(mt.transmission > 0)) continue;
            mt.side = THREE.FrontSide;
            mt.thickness = Math.min(mt.thickness ?? 0, 0.25);
            if (/juice|oil|liquid/i.test(mt.name)) { mt.transmission = 0; mt.roughness = 0.12; mt.clearcoat = 1; }
        }
    });
    src.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(src);
    const c = bb.getCenter(new THREE.Vector3());
    src.position.set(-c.x, -bb.min.y, -c.z);   // bottom at 0, centred in x and z
    const wrap = new THREE.Group();
    wrap.add(src);
    const size = bb.getSize(new THREE.Vector3());
    return { ...a, obj: wrap, h: size.y };
})));

function gradient(top, bottom) {
    const c = document.createElement('canvas');
    c.width = 2; c.height = 256;
    const g = c.getContext('2d');
    const lg = g.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0, top); lg.addColorStop(1, bottom);
    g.fillStyle = lg; g.fillRect(0, 0, 2, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function blob() {   // a soft round shadow, for under a stand
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(20,40,0,0.32)'); rg.addColorStop(1, 'rgba(20,40,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
}

/** One canvas in a box: renderer, scene, light, camera; it knows its own size and whether it is on screen. */
function stage(box, { fov = 30, shadows = false } = {}) {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    box.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = gradient('#f0fac6', '#e2f59c');
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 0.95;
    const key = new THREE.DirectionalLight('#ffffff', 2);
    key.position.set(-4, 8, 7);
    if (shadows) {
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.radius = 6;
        key.shadow.bias = -0.0005;
        Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 });
    }
    scene.add(key, new THREE.HemisphereLight('#ffffff', '#cfe98a', 0.5));
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
    const s = { renderer, scene, camera, box, visible: false, aspect: 1, update: () => {} };
    new ResizeObserver(() => {
        const r = box.getBoundingClientRect();
        renderer.setSize(r.width, r.height, false);
        s.aspect = r.width / Math.max(1, r.height);
        camera.aspect = s.aspect;
        camera.updateProjectionMatrix();
        s.resized?.();
    }).observe(box);
    new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; }).observe(box);
    return s;
}

/** Drag sideways to turn: returns a spin velocity that decays. */
function dragSpin(box) {
    const d = { v: 0, down: false, x: 0 };
    box.addEventListener('pointerdown', (e) => { d.down = true; d.x = e.clientX; box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', (e) => {
        if (!d.down) return;
        d.v = (e.clientX - d.x) * 0.012 * 60; d.x = e.clientX;
    });
    const up = () => { d.down = false; };
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    return d;
}

/** Where the pointer is over the box, -1..1 each way (0 when off it). */
function pointer(box) {
    const p = { x: 0, y: 0, on: false };
    box.addEventListener('pointermove', (e) => {
        const r = box.getBoundingClientRect();
        p.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        p.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
        p.on = true;
    });
    box.addEventListener('pointerleave', () => { p.on = false; p.x = p.y = 0; });
    return p;
}

// =====================================================================================================
// A: one stage, every aisle
function conceptA(root, models) {
    const box = root.querySelector('[data-box]');
    const s = stage(box, { shadows: true });
    const { scene, camera } = s;
    camera.position.set(0, 1.0, 6.6);
    camera.lookAt(0, 0.05, 0);
    const bgFrom = new THREE.Color(PANELS[0]), bgTo = new THREE.Color(PANELS[0]);
    scene.background = new THREE.Color(PANELS[0]);

    const stand = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.36, 0.26, 96),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 }));
    stand.position.y = -0.98;
    stand.receiveShadow = true;
    const shade = blob();
    shade.rotation.x = -Math.PI / 2;
    shade.scale.setScalar(4.2);
    shade.position.y = -1.18;
    scene.add(stand, shade);
    const TOP = -0.85;

    const holder = new THREE.Group();
    scene.add(holder);
    const items = models.map((m) => { const o = m.obj.clone(true); o.visible = false; holder.add(o); return { ...m, o }; });

    const word = root.querySelector('[data-word]');
    const chips = root.querySelector('[data-aisles]');
    chips.innerHTML = models.map((m, i) => `<button type="button" data-i="${i}">${m.aisle}</button>`).join('');
    const chipEls = [...chips.querySelectorAll('button')];

    const spin = dragSpin(box);
    let at = -1, next = 0, phase = 'in', t = 0, hold = 0, rot = 0, scale = 1;
    const HOLD = 2.6;
    function sizeFor(m) {
        const viewH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
        const viewW = viewH * s.aspect;
        return Math.min(2.45, viewW * 0.55) * m.k;
    }
    function show(i) {
        if (at >= 0) items[at].o.visible = false;
        at = i;
        const m = items[i];
        m.o.visible = true;
        scale = sizeFor(m);
        bgFrom.copy(scene.background); bgTo.set(PANELS[i % PANELS.length]);
        chipEls.forEach((c, k) => c.classList.toggle('is-on', k === i));
        word.classList.add('is-out');
        setTimeout(() => {
            word.textContent = m.aisle.toLowerCase();
            word.classList.remove('is-out'); word.classList.add('is-in');
            void word.offsetWidth;
            word.classList.remove('is-in');
        }, 230);
    }
    chips.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        next = +b.dataset.i; phase = 'out'; t = 0;
    });

    s.update = (dt) => {
        spin.v *= Math.exp(-dt * 3);
        rot += dt * (0.55 + spin.v);
        t += dt;
        let k = 1, lift = 0;
        if (phase === 'out') {
            const u = clamp01(t / 0.32);
            k = 1 - ease(u); rot += dt * 9 * u;
            if (u >= 1) { show(next); phase = 'in'; t = 0; }
        } else if (phase === 'in') {
            const u = clamp01(t / 0.7);
            k = back(u); lift = (1 - ease(u)) * 0.7;
            scene.background.lerpColors(bgFrom, bgTo, ease(clamp01(t / 0.5)));
            if (u >= 1) { phase = 'hold'; hold = 0; }
        } else {
            hold += dt;
            if (hold > HOLD && !spin.down) { next = (at + 1) % items.length; phase = 'out'; t = 0; }
        }
        if (at < 0) return;
        const m = items[at];
        const sc = scale * Math.max(0.001, k);
        m.o.scale.setScalar(sc);
        m.o.position.set(0, TOP + lift + Math.sin(performance.now() / 700) * 0.03, 0);
        holder.rotation.y = rot;
    };
    s.resized = () => { if (at >= 0) scale = sizeFor(items[at]); };
    show(0);
    return s;
}

// =====================================================================================================
// B: takes on any product
function drawPage(g, { bg, name, price, meter, win, lose }) {
    const W = 512, H = 760;
    g.clearRect(0, 0, W, H);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    rr(0, 0, W, H, 40); g.fillStyle = '#ffffff'; g.fill();
    if (win) { g.lineWidth = 10; g.strokeStyle = '#95bf47'; rr(5, 5, W - 10, H - 10, 36); g.stroke(); }
    rr(26, 26, W - 52, 450, 24); g.fillStyle = bg; g.fill();
    g.fillStyle = '#141414'; g.font = '600 34px Geist'; g.fillText(name, 30, 532);
    g.font = '500 30px Geist'; g.fillStyle = '#141414'; g.fillText(price, 30, 578);
    g.fillStyle = '#8a8a8a'; g.font = '500 21px Geist'; g.fillText(win ? 'Beat your photo' : 'Tested on shoppers', 30, 628);
    rr(30, 644, W - 60, 12, 6); g.fillStyle = '#ecebe8'; g.fill();
    rr(30, 644, Math.max(12, (W - 60) * meter), 12, 6); g.fillStyle = win ? '#95bf47' : lose ? '#b9b9b4' : '#141414'; g.fill();
    rr(30, 682, W - 60, 52, 26); g.fillStyle = '#141414'; g.fill();
    g.fillStyle = '#fff'; g.font = '500 22px Geist'; g.textAlign = 'center'; g.fillText(win ? 'Ships tonight' : 'Add to cart', W / 2, 716); g.textAlign = 'left';
    if (win) {
        rr(46, 46, 132, 44, 22); g.fillStyle = '#95bf47'; g.fill();
        g.fillStyle = '#fff'; g.font = '600 21px Geist'; g.fillText('✓ Winner', 64, 75);
    }
}

function conceptB(root, models) {
    const box = root.querySelector('[data-box]');
    const s = stage(box);
    const { scene, camera } = s;
    camera.position.set(0, -0.2, 10.2);
    const ptr = pointer(box);
    const fan = new THREE.Group();
    scene.add(fan);
    const CW = 2.3, CH = 3.42;
    const POS = [[-2.75, 0, -0.5, 0.3], [0, 0, 0.2, 0], [2.75, 0, -0.5, -0.3]];
    const cards = POS.map(([x, y, z, ry], i) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new RoundedBoxGeometry(CW, CH, 0.1, 4, 0.1), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.6 }));
        const cv = document.createElement('canvas');
        cv.width = 512; cv.height = 760;
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
        face.position.z = 0.052;
        const prod = new THREE.Group();
        prod.position.set(0, CH * (0.5 - 251 / 760) - 0.55, 0.5);
        g.add(body, face, prod);
        fan.add(g);
        return { g, cv, ctx: cv.getContext('2d'), tex, prod, items: [], home: { x, y, z, ry }, take: PANELS[i], meter: 0, drawn: '' };
    });
    // three clones of every product, one per card
    for (const c of cards) c.items = models.map((m) => { const o = m.obj.clone(true); o.visible = false; c.prod.add(o); return { ...m, o }; });

    let aisle = 0, t = 0, win = 1;
    const CYCLE = 5.6;
    const takes = () => {   // three different takes, never the same as the last time
        const p = [...PANELS].sort(() => Math.random() - 0.5);
        cards.forEach((c, i) => { c.take = i === 1 ? p[0] : p[i + 1]; });
        if (Math.random() < 0.35) cards[Math.random() < 0.5 ? 0 : 2].take = '#f3f3f0';
    };
    function setAisle(i) {
        aisle = i;
        win = [0, 1, 2][Math.floor(Math.random() * 3)];
        takes();
        for (const c of cards) c.items.forEach((m, k) => { m.o.visible = k === i; });
    }
    setAisle(0);
    const fit = () => Math.min(1, (2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360) * s.aspect) / 8.8);

    s.update = (dt, now) => {
        t += dt;
        if (t > CYCLE) { t = 0; setAisle((aisle + 1) % models.length); }
        const m = models[aisle];
        const flipIn = ease(clamp01(t / 0.7));
        const flipOut = ease(clamp01((t - (CYCLE - 0.55)) / 0.55));
        const test = clamp01((t - 0.6) / 2.2);
        const decided = t > 2.9;
        cards.forEach((c, i) => {
            const isWin = decided && i === win;
            const isLose = decided && i !== win;
            const target = isWin ? 0.92 : [0.55, 0.62, 0.5][i];
            c.meter += ((test * target) - c.meter) * Math.min(1, dt * 6);
            if (isWin && t > 2.9) c.meter += (1 - c.meter) * Math.min(1, dt * 4);
            const key = `${aisle}|${c.take}|${Math.round(c.meter * 40)}|${isWin}|${isLose}`;
            if (key !== c.drawn) {
                c.drawn = key;
                drawPage(c.ctx, { bg: c.take, name: m.name, price: m.price, meter: c.meter, win: isWin, lose: isLose });
                c.tex.needsUpdate = true;
            }
            const h = c.home;
            const up = isWin ? ease(clamp01((t - 2.9) / 0.5)) : 0;
            const down = isLose ? ease(clamp01((t - 2.9) / 0.5)) : 0;
            c.g.position.set(h.x * (1 - up * 0.04), h.y + up * 0.35 - down * 0.15, h.z + up * 1.2 - down * 0.4);
            c.g.rotation.y = h.ry * (1 - up) - (1 - flipIn) * Math.PI * 0.5 * (1 + i * 0.15) + flipOut * Math.PI * 0.5;
            c.g.scale.setScalar(1 - down * 0.06);
            const it = c.items[aisle];
            it.o.scale.setScalar(1.55 * m.k * (0.4 + 0.6 * flipIn) * (1 - flipOut * 0.6));
            it.o.rotation.y = Math.sin(now * 0.8 + i) * 0.5 + (isWin ? (t - 2.9) * 2.2 : 0);
        });
        fan.scale.setScalar(fit());
        fan.rotation.y += ((ptr.x * 0.22) - fan.rotation.y) * Math.min(1, dt * 4);
        fan.rotation.x += ((-ptr.y * 0.14) - fan.rotation.x) * Math.min(1, dt * 4);
    };
    return s;
}

// =====================================================================================================
// C: the aisle ring
function conceptC(root, models) {
    const box = root.querySelector('[data-box]');
    const s = stage(box, { shadows: true });
    const { scene, camera } = s;
    s.renderer.shadowMap.enabled = true;
    const key = scene.children.find((o) => o.isDirectionalLight);
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
    key.position.set(-3, 10, 6);
    camera.position.set(0, 4.4, 14.5);
    camera.lookAt(0, -0.9, 0);
    const spin = dragSpin(box);
    const ptr = pointer(box);

    const table = new THREE.Group();
    scene.add(table);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.22, 128), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
    plate.receiveShadow = true;
    table.add(plate);
    const shade = blob();
    shade.rotation.x = -Math.PI / 2;
    scene.add(shade);

    const tags = models.map((m) => {
        const el = document.createElement('span');
        el.className = 'c-tag';
        el.textContent = m.aisle;
        box.appendChild(el);
        return el;
    });
    const slots = models.map((m, i) => {
        const g = new THREE.Group();
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 64), new THREE.MeshStandardMaterial({ color: PANELS[i % PANELS.length], roughness: 0.6 }));
        pad.receiveShadow = true;
        pad.position.y = 0.15;
        const o = m.obj.clone(true);
        o.position.y = 0.19;
        g.add(pad, o);
        table.add(g);
        return { g, o, m, lift: 0, a: (i / models.length) * Math.PI * 2 };
    });

    let R = 3.6, rot = 0;
    function layout() {
        const viewH = 2 * camera.position.length() * Math.tan((camera.fov * Math.PI) / 360);
        const viewW = viewH * s.aspect;
        R = Math.min(4.1, viewW * 0.33);
        plate.scale.set(R + 0.95, 1, R + 0.95);
        plate.position.y = -1.2;
        shade.scale.setScalar((R + 1) * 2.6);
        shade.position.y = -1.36;
        table.position.y = 0;
        for (const sl of slots) sl.g.position.y = -1.2;
    }
    s.resized = layout;
    layout();

    const ray = new THREE.Raycaster();
    const v = new THREE.Vector3();
    s.update = (dt, now) => {
        spin.v *= Math.exp(-dt * 2.5);
        rot += dt * (0.14 + spin.v * 0.5);
        let hot = -1;
        if (ptr.on && !spin.down) {
            ray.setFromCamera({ x: ptr.x, y: ptr.y }, camera);
            const hits = ray.intersectObjects(slots.map((sl) => sl.o), true);
            if (hits.length) hot = slots.findIndex((sl) => { let p = hits[0].object; while (p) { if (p === sl.o) return true; p = p.parent; } return false; });
        }
        const r = box.getBoundingClientRect();
        let front = 0, fz = -1e9;
        slots.forEach((sl, i) => {
            const a = sl.a + rot;
            const x = Math.sin(a) * R, z = Math.cos(a) * R;
            sl.g.position.x = x; sl.g.position.z = z;
            sl.lift += ((i === hot ? 1 : 0) - sl.lift) * Math.min(1, dt * 8);
            const sc = 1.6 * sl.m.k * (1 + sl.lift * 0.18);
            sl.o.scale.setScalar(sc);
            sl.o.position.y = 0.19 + sl.lift * 0.35 + Math.sin(now * 1.3 + i) * 0.03;
            sl.o.rotation.y = now * 0.5 + i;
            if (z > fz) { fz = z; front = i; }
            v.set(x, -1.2 + 0.05, z + 0.75).project(camera);
            const el = tags[i];
            el.style.transform = `translate(${(v.x * 0.5 + 0.5) * r.width}px, ${(-v.y * 0.5 + 0.5) * r.height}px) translate(-50%, 0)`;
            el.style.opacity = (0.35 + 0.65 * ((z / R) * 0.5 + 0.5)).toFixed(2);
            el.style.zIndex = String(Math.round(z * 10 + 100));
        });
        tags.forEach((el, i) => el.classList.toggle('is-hot', i === (hot >= 0 ? hot : front)));
        box.style.cursor = hot >= 0 ? 'pointer' : '';
    };
    return s;
}

// =====================================================================================================
const stages = [];
(async () => {
    const models = await MODELS;
    await document.fonts.load('600 34px Geist').catch(() => {});
    const make = { a: conceptA, b: conceptB, c: conceptC };
    for (const el of document.querySelectorAll('[data-concept]')) stages.push(make[el.dataset.concept](el, models));
    let last = performance.now();
    const frame = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        for (const s of stages) {
            if (!s.visible) continue;
            s.update(dt, now / 1000);
            s.renderer.render(s.scene, s.camera);
        }
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    window.__lab = stages;
})();
