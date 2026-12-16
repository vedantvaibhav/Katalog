/** Whether this browser can draw the 3D hero (WebGL 2). Kept apart from hero3d.js so asking does not load three.js. */
export function webglOK() {
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
