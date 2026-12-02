import {
    CULLFACE_NONE,
    Color,
    Entity,
    SEMANTIC_POSITION,
    ShaderMaterial,
    Vec3
} from 'playcanvas';

// The studio the figure stands in: one gradient from the top of the screen to the bottom, with
// soft contact shadows under the shoes and one long shadow thrown across the floor.
//
// The gradient is worked out from where a pixel is on the screen, not where it is in the room,
// and both the floor and the backdrop (a big sphere round the scene) are drawn with it. So the
// floor has no edge and there is no horizon: the figure stands in a field of colour that stays
// put as the camera goes round, like a lit studio sweep.
//
// The shadows are not cast by the figure. They are shapes drawn into the floor: a soft one under
// each shoe, and a long one in the outline of a standing figure (narrow legs, a wide jacket, a
// small head), as a low light in front and to one side would throw it. It is sharp at the feet
// and softens along its length, and it darkens the floor towards a deep red rather than black.

/** The gradient, top of the screen to the bottom: [position 0..1, r, g, b] in sRGB. */
export const GRADIENT = [
    [0.0, 0.12, 0.02, 0.016],
    [0.3, 0.56, 0.06, 0.03],
    [0.62, 0.8, 0.2, 0.04],
    [1.0, 0.92, 0.39, 0.07]
];

const f = n => n.toFixed(4);
const stop = (s, glsl) => (glsl ? `vec3(${f(s[1])}, ${f(s[2])}, ${f(s[3])})` : `vec3f(${f(s[1])}, ${f(s[2])}, ${f(s[3])})`);
// colour at a height v on the screen (0 at the top), as shader code
const gradientCode = (glsl) => {
    const [a, b, c, d] = GRADIENT;
    const body = `
    ${glsl ? 'vec3' : 'var'} col = mix(${stop(a, glsl)}, ${stop(b, glsl)}, smoothstep(${f(a[0])}, ${f(b[0])}, v));
    col = mix(col, ${stop(c, glsl)}, smoothstep(${f(b[0])}, ${f(c[0])}, v));
    col = mix(col, ${stop(d, glsl)}, smoothstep(${f(c[0])}, ${f(d[0])}, v));
    return col;`;
    return glsl ? `vec3 studio(float v) {${body}\n}` : `fn studio(v: f32) -> vec3f {${body}\n}`;
};

const vertexGLSL = /* glsl */`
attribute vec4 vertex_position;

uniform mat4 matrix_model;
uniform mat4 matrix_viewProjection;

varying vec3 vWorld;

void main(void) {
    vec4 world = matrix_model * vertex_position;
    vWorld = world.xyz;
    gl_Position = matrix_viewProjection * world;
}
`;

const commonGLSL = /* glsl */`
#include "gammaPS"

uniform vec4 uViewport;     // width and height of the picture, pixels

${gradientCode(true)}

float studioHash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// the gradient at this pixel, with a little grain so it does not show as bands
vec3 studioHere() {
    float v = 1.0 - gl_FragCoord.y / uViewport.y;
    return studio(v) + (studioHash(gl_FragCoord.xy) - 0.5) * (2.0 / 255.0);
}
`;

const floorGLSL = /* glsl */`
${commonGLSL}
uniform vec4 uFeet;         // left shoe x, z; right shoe x, z
uniform vec4 uBody;         // body x, z; the way the figure faces x, z
uniform float uShadow;      // strength of the shadows 0..1 (they come in with the figure)
uniform vec4 uCast;         // the long shadow: the way it falls x, z (unit); its length (m); its strength

varying vec3 vWorld;

// soft shadow of one shoe: longer along the way the figure faces than across it
float floorShoe(vec2 d, vec2 fwd, vec2 side) {
    float a = dot(d, fwd) / 0.15;
    float b = dot(d, side) / 0.075;
    return exp(-(a * a + b * b));
}

// the long shadow at a point of the floor, given from the middle of the figure
float floorCast(vec2 c) {
    float t = dot(c, uCast.xy) / uCast.z;                   // 0 at the feet, 1 where the head falls
    if (t < -0.1 || t > 1.3) return 0.0;
    float across = abs(dot(c, vec2(-uCast.y, uCast.x)));
    float s = clamp(t, 0.0, 1.0);
    // the figure's outline along its length: legs, the jacket, the head
    float halfWidth = mix(0.13, 0.27, smoothstep(0.36, 0.5, s));
    halfWidth = mix(halfWidth, 0.085, smoothstep(0.8, 0.88, s));
    float soft = 0.02 + 0.16 * s;
    float shape = 1.0 - smoothstep(halfWidth - soft, halfWidth + soft, across);
    float ends = smoothstep(-0.08, 0.04, t) * (1.0 - smoothstep(0.92, 1.12, t));
    return shape * ends * mix(1.0, 0.45, s);
}

void main(void) {
    vec2 p = vWorld.xz;
    vec3 col = studioHere();

    vec2 fwd = uBody.zw;
    vec2 side = vec2(fwd.y, -fwd.x);
    float shoes = max(floorShoe(p - uFeet.xy, fwd, side), floorShoe(p - uFeet.zw, fwd, side));
    vec2 c = p - uBody.xy;
    float body = exp(-dot(c, c) / 0.17);
    col *= (1.0 - 0.7 * shoes * uShadow) * (1.0 - 0.2 * body * uShadow);
    col = mix(col, col * vec3(0.3, 0.1, 0.08), uCast.w * uShadow * floorCast(c));

    gl_FragColor = vec4(gammaCorrectOutput(decodeGamma(max(col, vec3(0.0)))), 1.0);
}
`;

const backdropGLSL = /* glsl */`
${commonGLSL}
void main(void) {
    gl_FragColor = vec4(gammaCorrectOutput(decodeGamma(max(studioHere(), vec3(0.0)))), 1.0);
}
`;

const vertexWGSL = /* wgsl */`
attribute vertex_position: vec4f;

uniform matrix_model: mat4x4f;
uniform matrix_viewProjection: mat4x4f;

varying vWorld: vec3f;

@vertex
fn vertexMain(input: VertexInput) -> VertexOutput {
    var output: VertexOutput;
    let world = uniform.matrix_model * input.vertex_position;
    output.vWorld = world.xyz;
    output.position = uniform.matrix_viewProjection * world;
    return output;
}
`;

const commonWGSL = /* wgsl */`
#include "gammaPS"

uniform uViewport: vec4f;

${gradientCode(false)}

fn studioHash(p: vec2f) -> f32 {
    return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.5453);
}

// here the picture's first row is at the top
fn studioHere() -> vec3f {
    let v = pcPosition.y / uniform.uViewport.y;
    return studio(v) + vec3f((studioHash(pcPosition.xy) - 0.5) * (2.0 / 255.0));
}
`;

const floorWGSL = /* wgsl */`
${commonWGSL}
uniform uFeet: vec4f;
uniform uBody: vec4f;
uniform uShadow: f32;
uniform uCast: vec4f;

varying vWorld: vec3f;

fn floorShoe(d: vec2f, fwd: vec2f, side: vec2f) -> f32 {
    let a = dot(d, fwd) / 0.15;
    let b = dot(d, side) / 0.075;
    return exp(-(a * a + b * b));
}

fn floorCast(c: vec2f) -> f32 {
    let t = dot(c, uniform.uCast.xy) / uniform.uCast.z;
    if (t < -0.1 || t > 1.3) { return 0.0; }
    let across = abs(dot(c, vec2f(-uniform.uCast.y, uniform.uCast.x)));
    let s = clamp(t, 0.0, 1.0);
    var halfWidth = mix(0.13, 0.27, smoothstep(0.36, 0.5, s));
    halfWidth = mix(halfWidth, 0.085, smoothstep(0.8, 0.88, s));
    let soft = 0.02 + 0.16 * s;
    let shape = 1.0 - smoothstep(halfWidth - soft, halfWidth + soft, across);
    let ends = smoothstep(-0.08, 0.04, t) * (1.0 - smoothstep(0.92, 1.12, t));
    return shape * ends * mix(1.0, 0.45, s);
}

@fragment
fn fragmentMain(input: FragmentInput) -> FragmentOutput {
    var output: FragmentOutput;
    let p = input.vWorld.xz;
    var col = studioHere();

    let fwd = uniform.uBody.zw;
    let side = vec2f(fwd.y, -fwd.x);
    let shoes = max(floorShoe(p - uniform.uFeet.xy, fwd, side), floorShoe(p - uniform.uFeet.zw, fwd, side));
    let c = p - uniform.uBody.xy;
    let body = exp(-dot(c, c) / 0.17);
    col *= (1.0 - 0.7 * shoes * uniform.uShadow) * (1.0 - 0.2 * body * uniform.uShadow);
    col = mix(col, col * vec3f(0.3, 0.1, 0.08), uniform.uCast.w * uniform.uShadow * floorCast(c));

    output.color = vec4f(gammaCorrectOutput(decodeGamma3(max(col, vec3f(0.0)))), 1.0);
    return output;
}
`;

const backdropWGSL = /* wgsl */`
${commonWGSL}
varying vWorld: vec3f;

@fragment
fn fragmentMain(input: FragmentInput) -> FragmentOutput {
    var output: FragmentOutput;
    output.color = vec4f(gammaCorrectOutput(decodeGamma3(max(studioHere(), vec3f(0.0)))), 1.0);
    return output;
}
`;

const p = new Vec3();
const q = new Vec3();

export class Stage {
    /** Strength of the shadows, 0..1. */
    shadow = 1;

    /** The long shadow: the way it falls across the floor (x, z), its length (m), its strength. */
    cast = { x: -0.78, z: -0.62, length: 1.75, strength: 0.72 };

    /**
     * @param {import('playcanvas').AppBase} app - The app.
     * @param {Entity} camera - Camera entity.
     */
    constructor(app, camera) {
        this.app = app;
        this.camera = camera;

        const make = (uniqueName, fragmentGLSL, fragmentWGSL) => {
            const material = new ShaderMaterial({
                uniqueName,
                vertexGLSL,
                fragmentGLSL,
                vertexWGSL,
                fragmentWGSL,
                attributes: { vertex_position: SEMANTIC_POSITION }
            });
            material.update();
            return material;
        };
        this.material = make('StudioFloor', floorGLSL, floorWGSL);
        this.backdropMaterial = make('StudioBackdrop', backdropGLSL, backdropWGSL);
        // the camera is inside the sphere
        this.backdropMaterial.cull = CULLFACE_NONE;
        this.backdropMaterial.update();

        // a touch below the soles, so the floor does not cut into the shoes
        const floor = new Entity('floor');
        floor.addComponent('render', { type: 'plane', material: this.material, castShadows: false, receiveShadows: false });
        floor.setLocalScale(24, 1, 24);
        floor.setLocalPosition(0, -0.004, 0);
        app.root.addChild(floor);
        this.floor = floor;

        const backdrop = new Entity('backdrop');
        backdrop.addComponent('render', { type: 'sphere', material: this.backdropMaterial, castShadows: false, receiveShadows: false });
        backdrop.setLocalScale(60, 60, 60);
        app.root.addChild(backdrop);
        this.backdrop = backdrop;

        // never seen once the backdrop is drawn; the middle of the gradient, in case it is not
        const mid = GRADIENT[2];
        camera.camera.clearColor = new Color(mid[1], mid[2], mid[3]);
    }

    /**
     * @param {Entity} figure - Entity the figure stands on; it may be turned about its middle.
     * @param {number} [stance] - Half the distance between the figure's feet, metres.
     * @param {boolean} [feet] - False for something with no feet on the floor (a floating jacket):
     * no shadows under shoes, only the soft one under its middle.
     */
    update(figure, stance = 0.1, feet = true) {
        const m = this.material;
        const M = figure.getWorldTransform();
        const device = this.app.graphicsDevice;
        const viewport = [device.width, device.height, 0, 0];
        m.setParameter('uViewport', viewport);
        this.backdropMaterial.setParameter('uViewport', viewport);

        // the shoes reach forward of the ankles
        M.transformPoint(p.set(stance, 0, 0.05), p);
        M.transformPoint(q.set(-stance, 0, 0.05), q);
        m.setParameter('uFeet', feet ? [p.x, p.z, q.x, q.z] : [1e3, 1e3, 1e3, 1e3]);

        M.transformPoint(p.set(0, 0, 0), p);
        M.transformVector(q.set(0, 0, 1), q);
        const l = Math.hypot(q.x, q.z) || 1;
        m.setParameter('uBody', [p.x, p.z, q.x / l, q.z / l]);
        m.setParameter('uShadow', this.shadow);
        // the long shadow turns with the figure's place, not with the figure: the light stays put
        const n = Math.hypot(this.cast.x, this.cast.z) || 1;
        m.setParameter('uCast', [this.cast.x / n, this.cast.z / n, this.cast.length, this.cast.strength]);
    }
}
