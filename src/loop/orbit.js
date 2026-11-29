// The hero's orbit, in three.js (loaded only when the hero mounts and motion is allowed):
// a glowing core, rings, and sixteen picture tiles circling it, with beams firing from the core
// to each tile in turn (a generation going out) and embers rising through it all.
import * as THREE from 'three';
import { IMG } from './data.js';

const COLS = 4, ROWS = 4, CW = 256, CH = 320;

function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

async function makeAtlas(crops) {
    const keys = [...new Set(crops.map((c) => c.key))];
    const imgs = Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await loadImage(IMG[k].src)])));
    const cv = document.createElement('canvas');
    cv.width = COLS * CW; cv.height = ROWS * CH;
    const g = cv.getContext('2d');
    crops.forEach((c, i) => {
        const im = imgs[c.key], dx = (i % COLS) * CW, dy = Math.floor(i / COLS) * CH;
        g.drawImage(im, c.x * im.naturalWidth, c.y * im.naturalHeight, c.w * im.naturalWidth, c.h * im.naturalHeight, dx, dy, CW, CH);
        // a hairline frame, the brand's cell edge
        g.strokeStyle = 'rgba(255,138,61,.55)'; g.lineWidth = 2; g.strokeRect(dx + 1, dy + 1, CW - 2, CH - 2);
    });
    return cv;
}

function glowTexture(stops) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function startOrbit(canvas, crops, { onReady } = {}) {
    const small = Math.min(innerWidth, innerHeight) < 700;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.25, 11);
    camera.lookAt(0, 0, 0);

    const world = new THREE.Group(); scene.add(world);
    const TILT = 0.42, ROLL = -0.16;
    const plane = new THREE.Group(); plane.rotation.set(TILT, 0, ROLL); world.add(plane);
    const toWorld = new THREE.Matrix4();

    // the core
    const glowTex = glowTexture([[0, 'rgba(255,250,240,1)'], [0.12, 'rgba(255,190,120,.95)'], [0.35, 'rgba(255,91,15,.55)'], [0.7, 'rgba(143,15,8,.15)'], [1, 'rgba(0,0,0,0)']]);
    const haloTex = glowTexture([[0, 'rgba(235,99,18,.45)'], [0.5, 'rgba(143,15,8,.18)'], [1, 'rgba(0,0,0,0)']]);
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, ...add }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, ...add }));
    world.add(halo, core);

    // the rings
    const ringMats = [];
    const ring = (r, op, seg = 160) => {
        const pts = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
        const m = new THREE.LineBasicMaterial({ color: 0xff5b0f, opacity: op, ...add });
        ringMats.push(m);
        const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), m); plane.add(l); return l;
    };
    const rings = [ring(1, 0.5), ring(1, 0.16), ring(1, 0.1)];

    // sparks on the inner ring
    const SP = 48;
    const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SP * 3), 3));
    const dotTex = glowTexture([[0, 'rgba(255,240,220,1)'], [0.3, 'rgba(255,138,61,.8)'], [1, 'rgba(0,0,0,0)']]);
    const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.14, color: 0xffb27a, ...add }));
    plane.add(sparks);

    // the tiles
    const atlas = new THREE.CanvasTexture(await makeAtlas(crops));
    atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
    const N = crops.length;
    const tiles = crops.map((_, i) => {
        const geo = new THREE.PlaneGeometry(0.8, 1);
        const col = i % COLS, row = Math.floor(i / COLS), uv = geo.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (col + uv.getX(k)) / COLS, 1 - (row + 1 - uv.getY(k)) / ROWS);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: atlas, transparent: true, depthWrite: false }));
        world.add(mesh); return mesh;
    });

    // beams from the core to every tile
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    beamGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    const beams = new THREE.LineSegments(beamGeo, new THREE.LineBasicMaterial({ vertexColors: true, ...add }));
    world.add(beams);

    // embers
    const E = small ? 140 : 260;
    const ePos = new Float32Array(E * 3), eVel = new Float32Array(E);
    const seed = (i, anyY) => { ePos[i * 3] = (Math.random() - 0.5) * 16; ePos[i * 3 + 1] = anyY ? (Math.random() - 0.5) * 10 : -5.5; ePos[i * 3 + 2] = (Math.random() - 0.5) * 6; eVel[i] = 0.2 + Math.random() * 0.55; };
    for (let i = 0; i < E; i++) seed(i, true);
    const eGeo = new THREE.BufferGeometry(); eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.09, color: 0xff7a2a, opacity: 0.85, ...add }));
    scene.add(embers);

    // sizing: the ring fits the screen's width on a phone
    let R = 3.4, W = 1, H = 1;
    function resize() {
        const r = canvas.parentElement.getBoundingClientRect();
        W = Math.max(1, r.width); H = Math.max(1, r.height);
        renderer.setSize(W, H, false);
        camera.aspect = W / H; camera.updateProjectionMatrix();
        const halfW = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
        const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
        R = Math.min(3.6, halfW * 0.8, halfH * 0.95);
        rings[0].scale.setScalar(R); rings[1].scale.setScalar(R * 0.62); rings[2].scale.setScalar(R * 1.28);
        const ts = R * 0.36; tiles.forEach((t) => t.scale.setScalar(ts));
        core.scale.setScalar(R * 0.9); halo.scale.setScalar(R * 3.2);
    }
    const ro = new ResizeObserver(resize); ro.observe(canvas.parentElement); resize();

    // pointer parallax
    let px = 0, py = 0, tx = 0, ty = 0;
    const onMove = (e) => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; };
    addEventListener('pointermove', onMove, { passive: true });

    let speed = 1, boost = 0, angle = 0, t0 = performance.now(), last = t0, raf = 0, running = false;
    const v = new THREE.Vector3(), orange = new THREE.Color(0xff5b0f), hot = new THREE.Color(0xffd2a8);

    function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const t = (now - t0) / 1000;
        boost *= Math.pow(0.35, dt); speed = 1 + boost;
        angle += dt * 0.16 * speed;
        px += (tx - px) * 0.04; py += (ty - py) * 0.04;
        world.rotation.y = px * 0.18; world.rotation.x = py * 0.08;

        const pulse = 1 + Math.sin(t * 1.6) * 0.06 + boost * 0.04;
        core.scale.setScalar(R * 0.9 * pulse);
        halo.material.opacity = 0.75 + Math.sin(t * 0.7) * 0.15;
        sparks.rotation.y = -angle * 2.4;
        const sp = sparkGeo.attributes.position;
        for (let i = 0; i < SP; i++) { const a = (i / SP) * Math.PI * 2; const r = R * 0.62 * (1 + Math.sin(i * 7.3 + t) * 0.02); sp.setXYZ(i, Math.cos(a) * r, Math.sin(t * 2 + i) * 0.03, Math.sin(a) * r); }
        sp.needsUpdate = true;
        ringMats[0].opacity = 0.42 + Math.sin(t * 0.9) * 0.12;

        plane.updateMatrixWorld(); toWorld.copy(plane.matrix);
        const active = (t * 1.4 * Math.sqrt(speed)) % N;
        const bp = beamGeo.attributes.position, bc = beamGeo.attributes.color;
        tiles.forEach((m, i) => {
            const a = angle + (i / N) * Math.PI * 2;
            v.set(Math.cos(a) * R, 0, Math.sin(a) * R).applyMatrix4(toWorld);
            m.position.copy(v);
            m.quaternion.copy(camera.quaternion);
            const depth = (v.z / R + 1) / 2; // 0 behind, 1 in front
            const b = 0.35 + depth * 0.65;
            m.material.color.setRGB(b, b * 0.92, b * 0.88);
            m.material.opacity = 0.45 + depth * 0.55;
            m.renderOrder = Math.round(depth * 100);
            let d = Math.abs(active - i); d = Math.min(d, N - d);
            const f = Math.exp(-d * d * 1.6) * (0.55 + depth * 0.45);
            bp.setXYZ(i * 2, 0, 0, 0); bp.setXYZ(i * 2 + 1, v.x, v.y, v.z);
            bc.setXYZ(i * 2, hot.r * f, hot.g * f, hot.b * f);
            bc.setXYZ(i * 2 + 1, orange.r * f * 0.5, orange.g * f * 0.5, orange.b * f * 0.5);
            const s = R * 0.36 * (1 + f * 0.08);
            m.scale.setScalar(s);
        });
        bp.needsUpdate = true; bc.needsUpdate = true;
        core.renderOrder = 50; halo.renderOrder = 0;

        for (let i = 0; i < E; i++) {
            ePos[i * 3 + 1] += eVel[i] * dt * (1 + boost * 0.3);
            ePos[i * 3] += Math.sin(t * 0.8 + i) * dt * 0.08;
            if (ePos[i * 3 + 1] > 5.5) seed(i, false);
        }
        eGeo.attributes.position.needsUpdate = true;

        renderer.render(scene, camera);
    }

    renderer.compile(scene, camera);
    onReady?.();
    return {
        setRunning(on) {
            if (on === running) return; running = on;
            if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf);
        },
        burst() { boost = Math.min(boost + 9, 24); },
        renderOnce() { frame(performance.now()); cancelAnimationFrame(raf); },
        dispose() {
            cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', onMove);
            scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
            renderer.dispose();
        }
    };
}
