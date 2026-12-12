// The pictures on hover: a chromatic split and a ripple, in WebGL (the owner likes it: "include
// that in all cards", 2 Dec 2026). One small canvas is laid over whichever card picture the
// pointer is on; it draws the same picture, cropped as the page crops it, split into its red,
// green and blue by how fast the pointer moves, with a faint ripple round the pointer. It fades in
// on enter and out on leave, and stops drawing when it is out. Not on touch screens and not with
// reduced motion. Used by the home's pages (src/pages.js) and the React pages (Shell.jsx).
//
// A card takes part if it matches HOSTS: Work's cards, the next case study, and anything marked
// data-rgb (journal cards, How it works' cards, the loop's case cards). Not a case study's big
// full-width picture: the owner wants no effect there.

const HOSTS = '.case, .next, [data-rgb]';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
let started_ = false;

/** Starts the effect for the whole document (safe to call more than once). */
export function startRgbHover() {
    if (started_) return;
    started_ = true;
    if (REDUCED.matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
    if (!gl) return;
    const shader = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return sh;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision mediump float;
varying vec2 v;uniform sampler2D t;uniform vec2 res,img,pos,mouse,vel;uniform float strength,time,zoom;
vec2 cover(vec2 uv){float ra=res.x/res.y,ri=img.x/img.y;vec2 s=ra>ri?vec2(1.,ri/ra):vec2(ra/ri,1.);return clamp((1.-s)*pos+uv*s,0.,1.);}
void main(){
  vec2 uv=(v-.5)/zoom+.5;
  vec2 d=uv-mouse;d.x*=res.x/res.y;float dist=length(d);
  vec2 dir=dist>.0001?d/dist:vec2(0.);dir.x*=res.y/res.x;
  uv+=dir*sin(dist*34.-time*5.)*exp(-dist*5.)*.005*strength;
  vec2 shift=(vel*.5+vec2(.0025,.001))*strength;
  float r=texture2D(t,cover(uv+shift)).r;float g=texture2D(t,cover(uv)).g;float b=texture2D(t,cover(uv-shift)).b;
  gl_FragColor=vec4(r,g,b,1.);
}`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['t', 'res', 'img', 'pos', 'mouse', 'vel', 'strength', 'time', 'zoom'].map(n => [n, gl.getUniformLocation(program, n)]));
    const textures = new Map();
    const texture = (img) => {
        if (textures.has(img.currentSrc || img.src)) return textures.get(img.currentSrc || img.src);
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        textures.set(img.currentSrc || img.src, tex);
        return tex;
    };
    const position = (img) => {
        const [x = '50%', y = '50%'] = (img.style.objectPosition || '50% 50%').split(/\s+/);
        return [parseFloat(x) / 100, parseFloat(y) / 100];
    };

    let shot = null, img = null, frame = 0, strength = 0, target = 0;
    const mouse = [0.5, 0.5], aim = [0.5, 0.5], vel = [0, 0];
    const started = performance.now();
    const draw = (now) => {
        frame = 0;
        if (!shot) return;
        strength += (target - strength) * 0.12;
        const nx = mouse[0] + (aim[0] - mouse[0]) * 0.18, ny = mouse[1] + (aim[1] - mouse[1]) * 0.18;
        vel[0] = vel[0] * 0.86 + (nx - mouse[0]) * 0.5;
        vel[1] = vel[1] * 0.86 + (ny - mouse[1]) * 0.5;
        mouse[0] = nx; mouse[1] = ny;
        const dpr = Math.min(1.5, devicePixelRatio || 1);
        const w = Math.round(shot.clientWidth * dpr), h = Math.round(shot.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);
        const zoom = new DOMMatrixReadOnly(getComputedStyle(img).transform === 'none' ? undefined : getComputedStyle(img).transform).a || 1;
        gl.uniform2f(u.res, w, h);
        gl.uniform2f(u.img, img.naturalWidth, img.naturalHeight);
        gl.uniform2f(u.pos, ...position(img));
        gl.uniform2f(u.mouse, mouse[0], mouse[1]);
        gl.uniform2f(u.vel, Math.max(-0.012, Math.min(0.012, vel[0])), Math.max(-0.012, Math.min(0.012, vel[1])));
        gl.uniform1f(u.strength, strength);
        gl.uniform1f(u.time, (now - started) / 1000);
        gl.uniform1f(u.zoom, zoom);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        canvas.style.opacity = String(Math.min(1, strength * 1.4));
        if (target === 0 && strength < 0.02) { canvas.remove(); shot = null; return; }
        frame = requestAnimationFrame(draw);
    };
    const hostOf = (el) => el?.closest?.(HOSTS);
    document.addEventListener('pointerover', (e) => {
        const host = hostOf(e.target);
        if (!host) return;
        // the card's picture: an <img> filling its box (object-fit: cover); pictures shown whole
        // (a garment on a soft fill) or drawn as backgrounds are left as they are
        const picture = host.matches('img') ? host : host.querySelector('img');
        if (!picture?.complete || !picture.naturalWidth || getComputedStyle(picture).objectFit !== 'cover') return;
        const s = picture.parentElement;
        if (s !== shot) {
            shot = s; img = picture; strength = 0;
            vel[0] = vel[1] = 0;
            gl.bindTexture(gl.TEXTURE_2D, texture(picture));
            shot.append(canvas);
        }
        target = 1;
        if (!frame) frame = requestAnimationFrame(draw);
    });
    document.addEventListener('pointerout', (e) => {
        const host = hostOf(e.target);
        if (host && !host.contains(/** @type {Node} */ (e.relatedTarget))) target = 0;
    });
    document.addEventListener('pointermove', (e) => {
        if (!shot) return;
        const r = shot.getBoundingClientRect();
        aim[0] = (e.clientX - r.left) / r.width;
        aim[1] = (e.clientY - r.top) / r.height;
    }, { passive: true });
}
