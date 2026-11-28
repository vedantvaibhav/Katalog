// Katalog's changes to the three captured outfits: one or two garments of each recoloured, in a
// palette that sets off the orange studio they stand in: indigo, cobalt, ecru. The owner turned
// down orange clothes, and then a loud green. The shader side is `recolour` in rig-shader.js.
//
// Nothing in the captures says which garment a gaussian belongs to, so a garment is a band of
// heights (in the figure's frame, metres from the floor) plus its colour as captured. Only
// gaussians inside the band AND close to that colour change, so hands, shoes and whatever is
// worn underneath keep their own. The captured colours were measured from the packs, band by
// band (the commonest colours in each 10 cm of height).
//   band   - heights the garment spans
//   ref    - its colour as captured
//   radius - how far a gaussian's hue (its colour over its brightness) may be from ref's and still change
//   to     - the colour it becomes, at ref's brightness; lighter and darker folds keep their shading

const RECOLOUR = {
    casual_01: [
        // the brown canvas work trousers to indigo, under the charcoal hoodie
        { band: [0.13, 0.86], ref: '#574535', radius: 0.28, to: '#27427a' }
    ],
    casual_02: [
        // the taupe camp shirt to ecru (pale, so the mannequin's arms beside it take no tint that
        // shows), and the indigo jeans to a clearer blue
        { band: [0.86, 1.5], ref: '#6c5950', radius: 0.17, to: '#a99b84' },
        { band: [0.1, 0.86], ref: '#131925', radius: 0.5, to: '#14244f' }
    ],
    outdoor_01: [
        // the dull blue shell jacket to cobalt; the charcoal trousers and the beanie keep theirs
        { band: [0.86, 1.62], ref: '#2b5383', radius: 0.7, to: '#1546ff' }
    ]
};

const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const luma = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

/**
 * The shader's uniforms for one outfit: two rules of three vec4s each. A missing rule has
 * strength 0 and changes nothing.
 *
 * @param {string} name - The outfit, as in figures.js.
 * @param {number} strength - 0 shows the outfit as captured, 1 recoloured.
 * @returns {Float32Array} 24 floats.
 */
export const recolourUniforms = (name, strength) => {
    const out = new Float32Array(24);
    (RECOLOUR[name] ?? []).slice(0, 2).forEach((rule, i) => {
        const ref = rgb(rule.ref), to = rgb(rule.to);
        out.set([rule.band[0], rule.band[1], rule.radius, strength, ...ref, luma(ref), ...to, 0], i * 12);
    });
    return out;
};
