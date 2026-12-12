# ctrl

The site of ctrl, conversion rate optimisation for product pages: the 3D studio home, plus /how-it-works (what we hand you, and the Warehouse), /loop (one product, a few hundred takes, one winner), /audit (a free product page audit that runs in the browser), /journal (ten long reads) and /design-system.

Formerly KTLG (catalog@ktlg) and, before that, Katalog. Renamed to ctrl on 11 Dec 2026.

A home page with three captured outfits in 3D in a gradient studio, and pages (Work, Say hi)
that come up over it.

Drag to look round the figure, scroll or pinch to zoom. Left alone, the camera drifts round it
by itself.

## Run it

```bash
npm install
```

```bash
npm run dev
```

`npm run build` writes a static site to `dist`.

It is deployed on Vercel, which serves the design system page at `/design-system` (`vercel.json` turns on clean addresses; the dev server does the same in `vite.config.js`).

| Add to the address | Effect |
|---|---|
| `#/work`, `#/services`, `#/contact` | Open on that page. |
| `?noshow` | The camera does not move by itself. |
| `?still` | The figure does not sway or breathe. |
| `?device=webgl2` / `webgpu` | Force a renderer. |
| `?recolour=0` | The outfits in their captured colours. |

## How it is made

- `index.html`: the markup and the copy on the pages. `src/site.css`: every style.
- `public/work/`, `public/brands/`: the case study images and brand logos (listed in `src/brands.js`).
- `src/model.js` and `src/splat/`: the stage. The three outfits as gaussian splats on a rigged
  figure, from the splat-fashion demo, with their clothes recoloured (`src/splat/recolour.js`).
- `src/stage.js`: the studio. One gradient from the top of the screen to the bottom, and the
  shadows on the floor.
- `src/pages.js`: the pages and how they come and go.
- `src/loader.js`: the loading screen.
- `public/morph-1m/`, `public/morph-500k/`: the outfits. Captures by Christoph Schindelar,
  CC BY 4.0.

The contact form does not send anything yet.

## Credits and licence

- Built with the [PlayCanvas](https://github.com/playcanvas/engine) engine (MIT).
- The project began as a fork of [splat-fashion](https://github.com/willeastcott/splat-fashion)
  by Will Eastcott (MIT, see `LICENSE`): the figure, its movement and the morph between outfits
  are that demo's, in `src/splat/`.
- The three outfits are captures by Christoph Schindelar, used under CC BY 4.0, recoloured here.
  The licence asks for this credit; it is also on the design system page.
