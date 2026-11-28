// The home page's stage: one figure, as a 3D model, in the gradient studio (src/stage.js).
//
// The figure is a mesh (public/figure/figure.glb), made from four photographs of it by an
// image-to-3D model and then put right by tools/figure-materials.py; CLAUDE.md has the story.
//
//   - It appears by building up from the feet: a band of dots rises through it, and the figure
//     is solid below the band (the build-up shader below).
//   - It is never quite still: it sways, breathes and turns its head to whoever is looking
//     (the three joints tools/figure-materials.py gives it).
//   - Drag to look round it, scroll or pinch to go in close. Left alone, the camera takes
//     itself round the figure and in to its details, and gives way the moment it is touched.
import {
    AppBase,
    AppOptions,
    Asset,
    BoundingBox,
    CameraComponentSystem,
    ContainerHandler,
    Entity,
    EnvLighting,
    FILLMODE_FILL_WINDOW,
    LAYERID_SKYBOX,
    LightComponentSystem,
    Mouse,
    RESOLUTION_AUTO,
    RenderComponentSystem,
    ScriptComponentSystem,
    ScriptHandler,
    TONEMAP_NEUTRAL,
    Texture,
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

/** How the model is stood in the studio. */
const FIGURE = {
    url: 'figure/figure.glb',
    height: 1.88            // metres, head to floor
};

/** Where the idle camera goes in to: a point on the figure (m), how close to stand, and from where. */
const SHOTS = [
    { focus: [0.0, 1.66, 0.04], distance: 1.25, yaw: 24 },      // the head
    { focus: [0.0, 1.28, 0.06], distance: 1.55, yaw: -18 },     // the knit and the lining
    { focus: [0.24, 0.9, 0.04], distance: 1.2, yaw: 42 },       // a hand and the cuff
    { focus: [-0.12, 1.32, 0.0], distance: 1.6, yaw: -128 },    // the back of the puffer and the hood
    { focus: [0.0, 0.16, 0.06], distance: 1.35, yaw: 30 }       // the shoes
];

const params = new URLSearchParams(location.search);
// ?figure=gen/figure-tripo.glb stands another model in the same studio, to compare it with this
// one, and &turn=-90 turns it to face the front if its file has it facing another way. On the dev
// server only: gen/ is not part of the build.
if (params.get('figure')) FIGURE.url = params.get('figure');
const base = import.meta.env.BASE_URL;
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('app'));

// the pages work whether or not this device can draw the stage
const loader = new Loader(document.getElementById('loader'));
const pages = new Pages();

const fail = (message, err) => {
    loader.fail(message);
    throw err;
};

let device;
try {
    device = await createGraphicsDevice(canvas, {
        deviceTypes: params.get('device') ? [params.get('device')] : ['webgpu', 'webgl2'],
        antialias: true
    });
} catch (err) {
    fail('This browser cannot show 3D graphics. Try a recent version of Chrome, Edge or Safari.', err);
}
device.maxPixelRatio = Math.min(window.devicePixelRatio, 2);

const options = new AppOptions();
options.graphicsDevice = device;
options.mouse = new Mouse(canvas);
options.touch = new TouchDevice(canvas);
options.componentSystems = [RenderComponentSystem, CameraComponentSystem, LightComponentSystem, ScriptComponentSystem];
options.resourceHandlers = [TextureHandler, ContainerHandler, ScriptHandler];

const app = new AppBase(canvas);
app.init(options);
app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
app.setCanvasResolution(RESOLUTION_AUTO);
window.addEventListener('resize', () => app.resizeCanvas());

// ---- camera --------------------------------------------------------------------------------
// A tall window stands the camera further back.
const tall = () => window.innerWidth <= 760 || window.innerWidth / window.innerHeight < 0.75;
const framing = () => {
    const aspect = window.innerWidth / window.innerHeight;
    if (!tall()) return { distance: 4.9, height: 0.96 };
    return { distance: aspect < 0.56 ? 6.6 : 5.8, height: 0.94 };
};
let frame = framing();
const PIVOT = new Vec3(0, frame.height, 0);
const camera = new Entity('camera');
camera.addComponent('camera', { fov: 28, nearClip: 0.05, farClip: 60, toneMapping: TONEMAP_NEUTRAL });
camera.setLocalEulerAngles(-3, 0, 0);
camera.setLocalPosition(camera.forward.clone().mulScalar(-frame.distance).add(PIVOT));
app.root.addChild(camera);
// the studio's backdrop is drawn by the stage; the lighting below must not draw a sky over it
camera.camera.layers = camera.camera.layers.filter(id => id !== LAYERID_SKYBOX);

// ---- lighting: a neutral studio for the model's materials to reflect --------------------------
// Six small pictures of a dark room with soft boxes in it, as a cube map. Nothing in it has a
// colour, so the metal stays grey; the red and orange of the backdrop do not light the figure.
const face = (draw) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const room = g.createLinearGradient(0, 0, 0, 128);
    room.addColorStop(0, '#5a5a5a');
    room.addColorStop(1, '#1e1e1e');
    g.fillStyle = room;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff';
    g.filter = 'blur(5px)';
    draw?.(g);
    return c;
};
const cube = new Texture(device, { cubemap: true, width: 128, height: 128, mipmaps: true, name: 'studio' });
cube.setSource([
    face(g => g.fillRect(34, 14, 60, 84)),                      // +x: a tall soft box
    face(g => g.fillRect(52, 8, 24, 100)),                      // -x: a strip
    face((g) => {                                               // +y: the ceiling, with a soft box
        g.fillStyle = '#767676';
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#ffffff';
        g.fillRect(24, 34, 80, 60);
    }),
    face((g) => {                                               // -y: the floor
        g.fillStyle = '#303030';
        g.fillRect(0, 0, 128, 128);
    }),
    face(g => g.fillRect(20, 10, 88, 76)),                      // +z: the big box in front
    face(g => g.fillRect(8, 20, 20, 80))                        // -z: a rim strip behind
]);
const lighting = EnvLighting.generateLightingSource(cube);
app.scene.envAtlas = EnvLighting.generateAtlas(lighting);
lighting.destroy();
app.scene.skyboxIntensity = 1.5;

const key = new Entity('key');
key.addComponent('light', { type: 'directional', intensity: 1.0, castShadows: false });
key.setLocalEulerAngles(38, 28, 0);
app.root.addChild(key);

// ---- studio ----------------------------------------------------------------------------------
const stage = new Stage(app, camera);
stage.shadow = 0;

// ---- the figure --------------------------------------------------------------------------------
let buffer;
try {
    const res = await fetch(`${base}${FIGURE.url}`);
    if (!res.ok) throw new Error(`could not fetch ${FIGURE.url}`);
    const total = Number(res.headers.get('content-length')) || 0;
    let got = 0;
    const counted = res.body.pipeThrough(new TransformStream({
        transform(chunk, controller) {
            got += chunk.byteLength;
            // the last of the count is for unpacking the model once it has arrived
            if (total) loader.set(0.92 * got / total);
            controller.enqueue(chunk);
        }
    }));
    buffer = await new Response(counted).arrayBuffer();
} catch (err) {
    fail('The figure could not be loaded. Check your connection and reload.', err);
}

const asset = new Asset('figure.glb', 'container', { url: URL.createObjectURL(new Blob([buffer])), filename: 'figure.glb' });
app.assets.add(asset);
await new Promise((resolve, reject) => {
    asset.ready(resolve);
    asset.once('error', reject);
    app.assets.load(asset);
}).catch(err => fail('The figure could not be shown on this device.', err));

// the model keeps the frame its file gives it; this holder is what is stood up in the studio
const figure = new Entity('figure');
app.root.addChild(figure);
const model = asset.resource.instantiateRenderEntity({ castShadows: false, receiveShadows: false });
figure.addChild(model);
if (params.get('turn')) figure.setLocalEulerAngles(0, Number(params.get('turn')) || 0, 0);
const joint = name => model.findByName(name);
const joints = { body: joint('body'), chest: joint('chest'), head: joint('head') };

// stand it up: scaled to its height, feet on the floor, middle over the origin. The mesh is
// in the armature's frame, which the file turns upright.
const meshInstances = model.findComponents('render').flatMap(r => r.meshInstances);
const bounds = () => {
    const box = new BoundingBox();
    const part = new BoundingBox();
    const upright = (joint('armature') ?? model).getWorldTransform();
    meshInstances.forEach((mi, i) => {
        part.setFromTransformedAabb(mi.mesh.aabb, upright);
        if (i === 0) box.copy(part);
        else box.add(part);
    });
    return box;
};
let box = bounds();
const scale = FIGURE.height / (box.halfExtents.y * 2);
figure.setLocalScale(scale, scale, scale);
box = bounds();
figure.setLocalPosition(-box.center.x, -(box.center.y - box.halfExtents.y), -box.center.z);
// it moves, so its box is not kept up: never cull it
for (const mi of meshInstances) mi.cull = false;

// ---- the build-up ----------------------------------------------------------------------------
// The figure is drawn up to a height that rises. Above that height, for the depth of a band,
// only dots of it are drawn: the surface is cut by a grid of small cells and a cell either
// shows a dot of it or nothing, fewer of them the higher up. The edge of the solid part and the
// dots glow. It is done in the material's own shader, through the engine's hooks for user code.
const BUILD = { duration: 2.8, band: 0.34, top: FIGURE.height + 0.1 };
const buildGLSL = {
    litUserDeclarationPS: /* glsl */`
        uniform vec4 uBuild;    // height it is solid up to (m); depth of the band of dots (m); unused; 1 while it runs
        float gBuildGlow = 0.0;
        float buildHash(vec3 p) {
            return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
        }
    `,
    litUserMainStartPS: /* glsl */`
        if (uBuild.w > 0.5) {
            float over = vPositionW.y - uBuild.x;
            if (over > uBuild.y) discard;
            if (over > 0.0) {
                float t = over / uBuild.y;
                vec3 g = vPositionW * 150.0;
                if (buildHash(floor(g)) < t || length(fract(g) - 0.5) > 0.46 - 0.22 * t) discard;
                gBuildGlow = 1.0;
            } else {
                gBuildGlow = smoothstep(-0.07, 0.0, over) * 0.85;
            }
        }
    `,
    litUserMainEndPS: /* glsl */`
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.84, 0.62), gBuildGlow);
    `
};
const buildWGSL = {
    litUserDeclarationPS: /* wgsl */`
        uniform uBuild: vec4f;
        var<private> gBuildGlow: f32 = 0.0;
        fn buildHash(p: vec3f) -> f32 {
            return fract(sin(dot(p, vec3f(127.1, 311.7, 74.7))) * 43758.5453);
        }
    `,
    litUserMainStartPS: /* wgsl */`
        if (uniform.uBuild.w > 0.5) {
            let over = vPositionW.y - uniform.uBuild.x;
            if (over > uniform.uBuild.y) { discard; }
            if (over > 0.0) {
                let t = over / uniform.uBuild.y;
                let g = vPositionW * 150.0;
                if (buildHash(floor(g)) < t || length(fract(g) - vec3f(0.5)) > 0.46 - 0.22 * t) { discard; }
                gBuildGlow = 1.0;
            } else {
                gBuildGlow = smoothstep(-0.07, 0.0, over) * 0.85;
            }
        }
    `,
    litUserMainEndPS: /* wgsl */`
        output.color = vec4f(mix(output.color.rgb, vec3f(1.0, 0.84, 0.62), gBuildGlow), output.color.a);
    `
};
const materials = [...new Set(meshInstances.map(mi => mi.material))];
for (const material of materials) {
    for (const [name, code] of Object.entries(buildGLSL)) material.getShaderChunks('glsl').set(name, code);
    for (const [name, code] of Object.entries(buildWGSL)) material.getShaderChunks('wgsl').set(name, code);
    material.setParameter('uBuild', [0, BUILD.band, 0, 1]);
    material.update();
}
let built = 0;              // 0..1; the figure is whole at 1
let building = false;
const setBuild = () => {
    const eased = built * built * (3 - 2 * built);
    const solid = -BUILD.band + eased * (BUILD.top + BUILD.band);
    for (const material of materials) material.setParameter('uBuild', [solid, BUILD.band, 0, built < 1 ? 1 : 0]);
    stage.shadow = Math.min(1, built * 1.6);
};
setBuild();

// ---- controls ----------------------------------------------------------------------------------
camera.addComponent('script');
const controls = camera.script.create(CameraControls, {
    properties: {
        enableFly: false,
        enablePan: false,
        focusPoint: PIVOT,
        // stops short of taking the camera under the floor
        pitchRange: new Vec2(-70, 4),
        zoomRange: new Vec2(0.5, 9)
    }
});
// a long glide after a drag or a scroll is let go
controls.rotateDamping = 0.985;
controls.zoomDamping = 0.985;
const setTurnSpeed = () => {
    controls.rotateSpeed = Math.max(0.2, 180 / window.innerWidth);
};
setTurnSpeed();
window.addEventListener('resize', setTurnSpeed);

// ---- the idle camera ---------------------------------------------------------------------------
// Left alone, the camera drifts from side to side round the figure, and every so often goes in
// to one of its details and comes back out. It works on a pose of its own (a point looked at, a
// distance and two angles) that chases wherever it is headed, so every move eases in and out.
// The controls stay on throughout and are told each frame what the camera is looking at, which
// keeps them holding it where it is put; any input simply stops the show, and they carry on
// from there.
const QUIET_BEFORE_SHOW = 5;
const show = { on: false, wide: true, time: 0, shot: -1, until: 0, focus: new Vec3(), distance: 0, yaw: 0, pitch: 0 };
const want = { focus: new Vec3(), distance: 0, yaw: 0, pitch: 0 };
const offset = new Vec3();
let quiet = 0;
const startShow = () => {
    show.on = true;
    show.wide = true;
    show.time = 0;
    show.until = 6;
    show.focus.copy(controls.focusPoint);
    offset.sub2(camera.getPosition(), show.focus);
    show.distance = offset.length() || 1;
    show.yaw = Math.atan2(offset.x, offset.z) * 180 / Math.PI;
    show.pitch = -Math.asin(offset.y / show.distance) * 180 / Math.PI;
};
const updateShow = (dt) => {
    show.time += dt;
    if (show.time > show.until) {
        // out to the whole figure after each detail, then on to the next one
        show.wide = !show.wide;
        if (!show.wide) show.shot = (show.shot + 1) % SHOTS.length;
        show.until = show.time + (show.wide ? 6.5 : 5.5);
    }
    const t = show.time;
    if (show.wide) {
        want.focus.copy(PIVOT);
        want.distance = frame.distance;
        want.yaw = 26 * Math.sin(t * 0.23 + 0.6);
        want.pitch = -4 + 2.5 * Math.sin(t * 0.31 + 1);
    } else {
        const shot = SHOTS[show.shot];
        want.focus.set(shot.focus[0], shot.focus[1], shot.focus[2]);
        want.distance = shot.distance;
        want.yaw = shot.yaw + 7 * Math.sin(t * 0.5);
        want.pitch = -6 + 2 * Math.sin(t * 0.37);
    }
    // the short way round to the angle wanted
    let turn = want.yaw - show.yaw;
    turn -= 360 * Math.round(turn / 360);
    const rate = 1 - Math.exp(-1.15 * dt);
    show.focus.lerp(show.focus, want.focus, rate);
    show.distance *= (want.distance / show.distance) ** rate;
    show.yaw += turn * rate;
    show.pitch += (want.pitch - show.pitch) * rate;

    const yaw = show.yaw * Math.PI / 180, pitch = show.pitch * Math.PI / 180;
    const flat = Math.cos(pitch) * show.distance;
    camera.setPosition(show.focus.x + Math.sin(yaw) * flat, show.focus.y - Math.sin(pitch) * show.distance, show.focus.z + Math.cos(yaw) * flat);
    camera.lookAt(show.focus);
    controls.focusPoint = show.focus;
};

const onInput = () => {
    quiet = 0;
    show.on = false;
};
for (const type of ['pointerdown', 'wheel', 'keydown', 'touchstart']) {
    window.addEventListener(type, onInput, { capture: true, passive: true });
}
canvas.addEventListener('pointerdown', () => canvas.classList.add('dragging'));
window.addEventListener('pointerup', () => canvas.classList.remove('dragging'));
window.addEventListener('resize', () => {
    const next = framing();
    if (next.distance === frame.distance) return;
    frame = next;
    PIVOT.y = frame.height;
    if (!show.on) controls.reset(PIVOT, camera.forward.clone().mulScalar(-frame.distance).add(PIVOT));
});

// ---- the figure's own movement -------------------------------------------------------------------
// Its joints are in the model's frame: x across, y front to back, z down. So a turn of the
// head is about z, a nod about x, and a lean to one side about y.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || params.has('still');
let life = 0;
let headYaw = 0;
const animate = (dt) => {
    if (still) return;
    life += dt;
    const breath = 0.5 + 0.5 * Math.sin(life * 1.55);
    joints.body?.setLocalEulerAngles(0.35 * Math.sin(life * 0.41 + 1), 0.55 * Math.sin(life * 0.33), 0);
    if (joints.chest) {
        joints.chest.setLocalEulerAngles(-0.5 * breath, 0.4 * Math.sin(life * 0.29 + 2), 0.9 * Math.sin(life * 0.24));
        joints.chest.setLocalScale(1 + 0.004 * breath, 1 + 0.014 * breath, 1);
    }
    if (joints.head) {
        // towards the camera, as far as a neck goes, and never in a hurry
        const at = camera.getPosition();
        const to = Math.atan2(at.x, at.z) * 180 / Math.PI;
        const aim = Math.max(-28, Math.min(28, to)) * 0.62;
        headYaw += (aim - headYaw) * (1 - Math.exp(-2.2 * dt));
        joints.head.setLocalEulerAngles(1.6 * Math.sin(life * 0.37) - 1, 1.2 * Math.sin(life * 0.27 + 1), -headYaw + 2 * Math.sin(life * 0.19));
    }
};

// ---- pages -------------------------------------------------------------------------------------
// a page covers the stage: nothing is drawn under it, and the clock stops, so the figure and
// the camera are found as they were left
const covered = (open) => {
    app.autoRender = !open;
    app.timeScale = open ? 0 : 1;
    if (!open) {
        quiet = 0;
        app.renderNextFrame = true;
        // opened on a page: the figure builds up the first time the home page is come to
        if (built === 0) building = true;
    }
};

// ---- frame -------------------------------------------------------------------------------------
let slow = 0;
let fast = 0;
let raised = false;
let raiseAfter = 20;
const fullRatio = device.maxPixelRatio;
app.on('update', (dt) => {
    if (building) {
        built = Math.min(1, built + dt / BUILD.duration);
        setBuild();
        if (built >= 1) {
            building = false;
            // straight into the show: the page opens already moving
            quiet = QUIET_BEFORE_SHOW;
        }
    }
    animate(dt);

    quiet += dt;
    if (!show.on && built >= 1 && !still && !params.has('noshow') && quiet >= QUIET_BEFORE_SHOW && !canvas.classList.contains('dragging')) startShow();
    if (show.on) updateShow(dt);

    // a device that cannot keep up draws at a lower resolution, a step at a time, and tries a
    // step back up after a good spell of fast frames
    if (!document.hidden && !building) {
        slow = dt > 1 / 28 ? slow + dt : Math.max(0, slow - dt);
        fast = dt < 1 / 45 ? fast + dt : Math.max(0, fast - 4 * dt);
        if (slow > 2 && device.maxPixelRatio > 1) {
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

    stage.update(figure);
});

// ---- go ------------------------------------------------------------------------------------------
app.start();
// a frame or two with the figure not yet begun, so its shaders are compiled behind the loader
await new Promise(resolve => app.once('frameend', resolve));
await new Promise(resolve => app.once('frameend', resolve));
loader.set(1);
await loader.leave();
pages.onChange = covered;
if (pages.current) covered(true);
else building = true;

// handy for poking at things from the console
window.demo = { app, camera, controls, figure, model, joints, stage, pages, loader, show, materials, FIGURE, BUILD, SHOTS };
