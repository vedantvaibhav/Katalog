// The home page's stage: the three captured outfits of the splat-fashion demo, as Gaussian
// splats on one rigged figure, in catalog@ktlg's gradient studio (src/stage.js).
//
// Everything that moves is the demo's own, from src/splat/: the figure breathes, sways and
// turns its head to the camera (rig.js), the outfit pills morph from one look to the next on a
// rising wave of dots (morph.js), and left alone the demo runs itself, taking the camera in to
// one piece after another (director.js, closeup.js). The demo's labels on the clothes are not
// shown (callouts.js is switched off, and #overlay is hidden in site.css): the owner wants only
// the clothes.
// catalog@ktlg's changes: one or two garments of each outfit recoloured to set off the orange studio
// (splat/recolour.js), the studio, the loader and the pages. The demo's developer controls,
// presentation mode and shopping bag are left out.
//
// The captures are CC BY 4.0 by Christoph Schindelar. The owner had the credit taken off the
// home page; it is on the design system page and in the README.
// the site-wide Easter eggs (src/eggs/, its own stream)
import { startEggs } from './eggs/index.js';
import {
    AppBase,
    AppOptions,
    CameraComponentSystem,
    ContainerHandler,
    Entity,
    FILLMODE_FILL_WINDOW,
    GSplatComponentSystem,
    GSplatHandler,
    LightComponentSystem,
    Mouse,
    RESOLUTION_AUTO,
    RenderComponentSystem,
    ScriptComponentSystem,
    ScriptHandler,
    TextureHandler,
    TouchDevice,
    Vec2,
    Vec3,
    createGraphicsDevice
} from 'playcanvas';
import { CameraControls } from 'playcanvas/scripts/esm/camera-controls.mjs';

import { Loader } from './loader.js';
import { Pages } from './pages.js';
import { Stage } from './stage.js';
import { Callouts } from './splat/callouts.js';
import { Closeup } from './splat/closeup.js';
import { Director } from './splat/director.js';
import { figureOrder, figures } from './splat/figures.js';
import { HEIGHT, Morph } from './splat/morph.js';
import { recolourUniforms } from './splat/recolour.js';
import { rigGLSL, rigWGSL } from './splat/rig-shader.js';
import { Rig } from './splat/rig.js';

startEggs();

const params = new URLSearchParams(location.search);
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('app'));

// the loading screen and the pages come first, so the count shows while the outfits arrive
const loader = new Loader(document.getElementById('loader'));
const pages = new Pages();

const fail = (message, err) => {
    loader.fail(message);
    throw err;
};

// WebGPU sorts the splats on the GPU and is about twice as fast; WebGL2 is behind it
const deviceTypes = params.get('device') ? [params.get('device')] : ['webgpu', 'webgl2'];
let device;
try {
    // gaussian splats do not benefit from MSAA
    device = await createGraphicsDevice(canvas, { deviceTypes, antialias: false });
} catch (err) {
    fail('This browser cannot show 3D graphics. Try a recent Chrome, Edge or Safari.', err);
}
device.maxPixelRatio = Math.min(window.devicePixelRatio, 2);
// the outfits are not kept in memory once on the GPU, so a lost context cannot be refilled
device.on('devicerestored', () => location.reload());

const createOptions = new AppOptions();
createOptions.graphicsDevice = device;
createOptions.mouse = new Mouse(canvas);
createOptions.touch = new TouchDevice(canvas);
createOptions.componentSystems = [RenderComponentSystem, CameraComponentSystem, LightComponentSystem, ScriptComponentSystem, GSplatComponentSystem];
createOptions.resourceHandlers = [TextureHandler, ContainerHandler, ScriptHandler, GSplatHandler];

const app = new AppBase(canvas);
app.init(createOptions);
app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
app.setCanvasResolution(RESOLUTION_AUTO);
window.addEventListener('resize', () => app.resizeCanvas());

// ---- outfits -------------------------------------------------------------------------------
// ?look3=<name> puts another outfit from figures.js in the third place, to try a new one
const looks = figureOrder.slice();
if (figures[params.get('look3')]) looks[2] = params.get('look3');
const defs = looks.map(name => figures[name]);
// "lite" is 500k gaussians an outfit, "standard" 1M. A phone (a window 768px wide or less, or a
// touch screen under 600px) or a device with little memory gets lite; ?detail= picks either
const TIERS = { lite: 'morph-500k', standard: 'morph-1m' };
const phone = matchMedia('(max-width: 768px)').matches || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
const lowMemory = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
const wanted = params.get('detail') in TIERS ? params.get('detail') : (phone || lowMemory ? 'lite' : 'standard');
const order = wanted === 'lite' ? ['lite', 'standard'] : ['standard', 'lite'];
const base = import.meta.env.BASE_URL;
const bands = defs.map(def => def.callouts.map(callout => callout.focus?.y ?? null));

// only the first outfit is fetched before the page opens; the others follow in the background
let morph;
for (const tier of order) {
    try {
        morph = await Morph.load(device, `${base}${TIERS[tier]}`, looks, p => loader.set(0.92 * p), bands);
        break;
    } catch (err) {
        console.warn(err.message);
    }
}
if (!morph) fail('The outfits could not be loaded. Check your connection and reload the page.', new Error('no outfit pack found'));

const figure = new Entity('figure');
figure.addComponent('gsplat', { resource: morph.container });
app.root.addChild(figure);
morph.attach(figure.gsplat);
if (morph.sh) app.scene.gsplat.colorUpdateAngle = 2;

// ---- camera --------------------------------------------------------------------------------
// a tall, narrow window stands the camera further back and aims lower
const framing = () => (window.innerWidth / window.innerHeight < 0.75 ? { distance: 6.3, height: 0.86 } : { distance: 4.6, height: 0.98 });
let frame = framing();
const PIVOT = new Vec3(0, frame.height, 0);
const camera = new Entity('camera');
camera.addComponent('camera', { fov: 28, nearClip: 0.1, farClip: 50 });
camera.setLocalEulerAngles(-4, 18, 0);
camera.setLocalPosition(camera.forward.clone().mulScalar(-frame.distance).add(PIVOT));
app.root.addChild(camera);
camera.addComponent('script');
const controls = camera.script.create(CameraControls, {
    properties: { enableFly: false, focusPoint: PIVOT, pitchRange: new Vec2(-60, 5), zoomRange: new Vec2(0.8, 9) }
});
// a swipe right across a narrow window turns the figure half a turn at least
const setTurnSpeed = () => {
    controls.rotateSpeed = Math.max(0.2, 180 / window.innerWidth);
};
setTurnSpeed();
window.addEventListener('resize', setTurnSpeed);
// zooming glides to a stop a little longer than the demo's (0.98): the owner asked for it smoother
controls.zoomDamping = 0.99;

// ---- studio --------------------------------------------------------------------------------
const stage = new Stage(app, camera);

// ---- rig and recolouring -------------------------------------------------------------------
const rig = new Rig(defs[0]);
const material = app.scene.gsplat.material;
material.getShaderChunks('glsl').set('gsplatModifyVS', rigGLSL);
material.getShaderChunks('wgsl').set('gsplatModifyVS', rigWGSL);
// ?recolour=0 shows the outfits as they were captured
const recolourOn = params.get('recolour') === '0' ? 0 : 1;
const recolours = looks.map(name => recolourUniforms(name, recolourOn));
// WebGL2 hands the colour hook a slightly different colour from the stored one that WebGPU
// hands it. 0.7 was found by eye: with it the two renderers recolour alike (?space= to try others)
const tune = { space: Number(params.get('space')) || (device.isWebGPU ? 1 : 0.7) };

// ---- outfit pills --------------------------------------------------------------------------
const pills = document.getElementById('outfits');
const change = i => morph.morphTo(i);
// each pill reads as a line of a catalog: a SKU number over the look's name
const buttons = defs.map((def, i) => {
    const button = document.createElement('button');
    const sku = document.createElement('span');
    sku.className = 'sku';
    sku.textContent = `SKU ${String(i + 1).padStart(3, '0')}`;
    button.append(sku, def.label);
    button.addEventListener('click', () => change(i));
    pills.appendChild(button);
    return button;
});
// the orange behind the look that is on: one piece that slides from pill to pill
const thumb = document.createElement('i');
thumb.className = 'thumb';
pills.prepend(thumb);
let shown = -1;
const placeThumb = () => {
    pills.style.setProperty('--x', `${buttons[shown].offsetLeft}px`);
    pills.style.setProperty('--w', `${buttons[shown].offsetWidth}px`);
};
const markActive = () => {
    const now = morph.busy ? morph.to : morph.from;
    if (now === shown) return;
    shown = now;
    buttons.forEach((b, i) => b.classList.toggle('active', i === shown));
    placeThumb();
};
markActive();
// the pills change size when the lettering's font arrives and at the phone breakpoint
new ResizeObserver(placeThumb).observe(pills);
buttons.forEach((b, i) => b.classList.toggle('waiting', !morph.ready[i]));
(async () => {
    for (let i = 0; i < defs.length; i++) {
        if (morph.ready[i]) continue;
        try {
            await morph.loadOutfit(i, p => buttons[i].style.setProperty('--loaded', `${Math.round(p * 100)}%`));
            buttons[i].classList.remove('waiting');
        } catch (err) {
            console.error(err);
            buttons[i].classList.add('failed');
            buttons[i].title = 'This outfit could not be loaded';
        }
    }
})();

// ---- close-ups and the show ----------------------------------------------------------------
// The demo's labels are switched off. They are still made, because the show and the close-ups
// go by them: which piece is picked is a label's slot (callouts.pinned, callouts.slots[i].def).
const callouts = new Callouts(document.getElementById('overlay'), defs, String, []);
callouts.enabled = false;
const closeup = new Closeup({ camera, controls, pivot: PIVOT, aspect: () => canvas.width / canvas.height });
const bodies = defs.map((def, i) => ({
    top: morph.meta.figures[looks[i]].topY,
    box: callout => morph.extents[i]?.[def.callouts.indexOf(callout)] ?? null
}));
const director = new Director({ camera, controls, pivot: PIVOT, callouts, closeup, bodies, morph, change, defs });
director.distance = frame.distance - 0.05;

window.addEventListener('resize', () => {
    const next = framing();
    if (next.distance === frame.distance) return;
    frame = next;
    PIVOT.y = frame.height;
    director.distance = frame.distance - 0.05;
    if (!director.active) {
        closeup.cancel();
        callouts.pinned = -1;
        controls.reset(PIVOT, camera.forward.clone().mulScalar(-frame.distance).add(PIVOT));
    }
});

// Left alone for a while the demo runs itself, and any input hands control back. Unlike the
// original it does not start on arrival: the owner did not want the camera going in close the
// moment the page opens. ?noshow keeps it still.
const QUIET_BEFORE_SHOW = 30;
let quiet = 0;
const attract = !params.has('noshow');
const idle = !params.has('still');
const onInput = () => {
    quiet = 0;
    if (director.active) director.stop();
};
for (const type of ['pointerdown', 'wheel', 'keydown', 'touchstart']) {
    window.addEventListener(type, onInput, { capture: true, passive: true });
}
window.addEventListener('pointermove', () => {
    if (!director.active) quiet = 0;
}, { passive: true });
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !pages.current) callouts.pinned = -1;
});
// a tap on the scene lets go of a picked piece; a drag (looking round it) does not
let press = null;
canvas.addEventListener('pointerdown', (e) => {
    canvas.classList.add('dragging');
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
});
window.addEventListener('pointerup', () => canvas.classList.remove('dragging'));
canvas.addEventListener('pointerup', (e) => {
    if (!press || press.id !== e.pointerId) return;
    const tap = Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8 && performance.now() - press.at < 500;
    press = null;
    if (tap) callouts.pinned = -1;
});

// ---- frame ---------------------------------------------------------------------------------
const cameraPos = new Vec3();
let slow = 0, fast = 0, raised = false, raiseAfter = 20;
const fullRatio = device.maxPixelRatio;
app.on('update', (dt) => {
    // under a page nothing is drawn and the clock is stopped: there is nothing to work out
    if (!app.autoRender) return;
    quiet += dt;
    if (!director.active && attract && quiet >= QUIET_BEFORE_SHOW && !morph.busy) director.start();
    director.update(dt);

    if (director.active) {
        closeup.cancel();
    } else {
        const picked = callouts.pinned >= 0 && !morph.busy ? callouts.slots[callouts.pinned].def : null;
        closeup.follow(picked, bodies[morph.from]);
        closeup.update(dt);
    }

    // a device that cannot keep up renders smaller, a step at a time, and tries back up later
    if (!morph.busy && !document.hidden && dt > 0) {
        slow = dt > 1 / 28 ? slow + dt : Math.max(0, slow - dt);
        fast = dt < 1 / 45 ? fast + dt : Math.max(0, fast - 4 * dt);
        if (slow > 3 && device.maxPixelRatio > 1) {
            device.maxPixelRatio = Math.max(1, device.maxPixelRatio * 0.8);
            app.resizeCanvas();
            if (raised) raiseAfter *= 2;
            raised = false;
            slow = fast = 0;
        } else if (fast > raiseAfter && device.maxPixelRatio < fullRatio) {
            device.maxPixelRatio = Math.min(fullRatio, device.maxPixelRatio * 1.25);
            app.resizeCanvas();
            raised = true;
            slow = fast = 0;
        }
    }

    morph.update(dt);
    markActive();

    rig.setPose(defs[morph.from], defs[morph.to], morph.blend);
    rig.rigInv.copy(figure.getWorldTransform()).invert();
    rig.rigInv.transformPoint(camera.getPosition(), cameraPos);
    morph.setView(cameraPos);
    rig.update(dt, { idle, intensity: 1, follow: true, cameraPos });
    rig.apply(material, figure, false, true);

    // the outfit shown and the one it is becoming; the shader picks between them for each gaussian
    material.setParameter('uRecolA[0]', recolours[morph.from]);
    material.setParameter('uRecolB[0]', recolours[morph.to]);
    // where the morph's wave is, as morph.js gives it to its own shader
    material.setParameter('uRecolWave', [morph.eased * (1 + morph.stagger), morph.stagger, morph.tilt[0], morph.tilt[1]]);
    material.setParameter('uRecolWave2', [HEIGHT, morph.noise, morph.busy ? 1 : 0, 0]);
    material.setParameter('uRecolSpace', tune.space);

    callouts.update(dt, { camera, figure, rig, morph });
    stage.update(figure, 0.1);
    material.update();
});

// ---- the pages -----------------------------------------------------------------------------
// while a page covers the home, the stage stops drawing and its clock stops
const covered = (open) => {
    app.autoRender = !open;
    app.timeScale = open ? 0 : 1;
    if (!open) {
        quiet = 0;
        app.renderNextFrame = true;
    }
};

app.start();
await new Promise(resolve => app.once('frameend', resolve));
await new Promise(resolve => app.once('frameend', resolve));
loader.set(1);
await loader.leave();
pages.onChange = covered;
if (pages.current) covered(true);

window.demo = { app, camera, controls, figure, rig, morph, material, device, callouts, closeup, director, stage, pages, loader, change, recolours, tune };
