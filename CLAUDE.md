# Project notes for Claude

A site for an agency called Katalog: a home page that is three captured outfits in 3D in a
gradient studio, and pages (Work and its case studies, Services, Get in touch) that come up over
it, plus a design system page. Built on the PlayCanvas engine.

It is a fork of the splat-fashion demo (github.com/willeastcott/splat-fashion: three captured
outfits as gaussian splats on one rigged figure). The home page is that demo's stage again, at
the owner's request, after two detours: its outfits were first dropped for a generated mesh
figure, which the owner later said they did not like ("I don't like the 3D that we've built").
The git remote still points at the original author's repository; nothing here has been committed.

## Map

| File | What it holds |
|---|---|
| `index.html` | The markup: the home page's logo and nav, the loading screen, and the pages with their copy |
| `src/site.css` | Every style: the tokens, the home page, the pages and their pieces. The design system page reads it too |
| `design-system.html` | The brand's design system, at /design-system: tokens, type, logo, motion and every component, shown with the site's own styles |
| `public/work/`, `public/brands/`, `public/brand/` | The case study images, the brand logos (from shopos.ai), and Katalog's own mark |
| `src/model.js` | The home stage: loads the outfits, sets up camera, rig, labels, pills, the show, and the frame loop |
| `src/splat/` | The demo's own code, as it was: rig, morph, pack format, labels, close-ups, the show. Plus `recolour.js`, ours |
| `public/morph-1m/`, `public/morph-500k/` | The three outfits, 1M and 500k gaussians each (restored from git; 72 MB) |
| `src/stage.js` | The studio: one gradient from the top of the screen to the bottom, soft shadows under the shoes, one long shadow across the floor |
| `src/pages.js` | The pages: the sheet that brings one up, the sheet between two, going home, the address (`#/work/shein`), things rising in as they are scrolled to, the country code list on the form |
| `src/cases.js` | The seven case studies: Work's rows and each case study's own page are made from it |
| `src/brands.js` | The brands' logos: Services' grid and the line that drifts past on Get in touch are made from it |
| `gen/build-ds.py` | Writes `design-system.html`. Run it from this folder after changing what that page says |
| `gen/wave-out.py` | Writes the going-home wave's keyframes (`wave-out` in `src/site.css`) |
| `wordmark.html` | The wordmark options the owner chose from (D); dev server only, not part of the site |
| `src/loader.js` | The loading screen: a count and nothing else |
| `gen/mesh-figure/` | The mesh figure that was on the home page before, and its stage code. Not used |

## What the owner has asked for, and turned down

- The home page is the splat-fashion demo's figure "as it is, the movement and everything":
  breathing, the head following, the morph between outfits, the show when left alone. Without
  the demo's labels and prices on the clothes. With three pills to change outfit.
- The clothes are recoloured in a palette that sets off the orange studio: indigo, cobalt, ecru
  (`src/splat/recolour.js`). Orange clothes were turned down, then a loud green. Jeans and
  trousers lean blue. Only colour can change: the shapes are the captures'.
- The Shirt look's mannequin was captured without hands (its arms end in caps at the wrists).
  Hands copied over from the Hoodie's mannequin were tried and turned down as half cut off: leave
  it as captured. The owner does not much like the third look (Outdoor) but said to leave it.
- The pills read as catalog lines: a SKU number over the look's name. The orange behind the look
  that is on is one piece that slides from pill to pill (`.thumb`); it does not jump.
- Zooming glides to a stop a little longer than the demo's (`controls.zoomDamping` in
  `src/model.js`): the owner asked for the zoom in and out to be smoother.
- Handling is the original demo's: drag to turn, scroll or pinch to zoom, right-drag or two
  fingers to pan. The demo's labels on the clothes and its credit line are not shown.
- The mesh figure (a generated chrome mannequin in a puffer) was turned down in the end. So was
  the little arc under the figure hinting it can be turned.
- The background: the gradient `src/stage.js` draws, dark at the top, orange at the foot and not
  yellow (the same stops are in `--studio` in `src/site.css`). A backdrop that came baked into a
  generated video was rejected. Do not change it without being asked.
- Motion is simple: fades. The loader fades away and the home fades in under it (no sliding, and
  the camera does not go in close on arrival). Between two pages the old one fades out and the
  new one fades in. Two moves have travel in them: a page coming up over the home, on a gentle
  wave (`wave-in` in `src/site.css`), and going home, the page lifting away from the bottom up so
  the home comes up from below, on a wave the owner asked to be "slightly springy" (`wave-out`,
  written by `gen/wave-out.py`: its edge leans, swings past level and settles). Turned down
  along the way: an orange sheet ahead of the white one, rounded corners, a springy overshoot on
  the way in, a steep wave, and the wave between two pages. No About page.
- The brand is Katalog. For now the site shows the mark alone (`public/brand/katalog-mark.svg`,
  the owner's), in the brand orange: "just the K, for now". The name beside it in Bricolage
  Grotesque ExtraBold (option D in `wordmark.html`, the owner's pick) is kept for later; `.logo
  .word` in `src/site.css` still styles it. The name set in Bebas was turned down.
- The pages follow memetic.design, which the owner gave as the reference, for two things: its
  fonts (Bebas Neue for the lettering, Geist for everything else) and its cells with hairlines
  between them (`.grid` in `src/site.css`). Three more things taken from it were turned down: the
  side column (the logo and the pages go in a bar across the top), the bands of dots between
  sections (plain space instead, the same between every block: `--gap`), and the monospace font
  for small labels (they are in Geist, like the copy).
- Work is a list of cards, as on memetic.design: each framed by a hairline, a small gap between
  them, tall enough that one and a half fit in a window. The picture meets the text side with no
  line or gap between them. On hover only its bar turns orange: an orange frame round the whole card was turned down. The picture is on the left; on the right the name, its number under it
  (never beside it), two sentences, what the work was, and "Read the case study" as a bar across
  the foot. A label following the pointer, a bento grid and a "Go to shopos.ai" link were all
  turned down. A row opens our own case study page (#/work/<slug>). No count of case studies.
- A picture is always on the left, on Work and on a case study's page alike.
- On a case study's page, every section is its heading on the left and its content on the right.
- The top bar on the pages scrolls with its page and is replaced with it: a fixed bar that stayed
  put while the page under it changed was turned down.
- Services: the heading, the four numbers under it, then the brands. "What you get" was removed.
- Pictures mix orange with black. All-orange frames were turned down as too much orange.
- Spacing is tight: the owner found the pages too airy. Keep blocks close (`--gap`).
- Logos are in their own colours, small in their cells.
- Get in touch has the layout of shopos.ai's contact page in our own language: "Get in touch."
  in Bebas with the line under it on the left, the brands drifting past in a row of hairline cells along the foot of that
  column, its foot level with the form's, and on the right the form as cells on the hairline grid
  with the black bar button. A
  copy of shopos.ai's own styling (a heavy sans heading, rounded grey fields, a pill button) was
  turned down: "that layout, but our language".
- The wordmark, the nav and the headings share one lettering (`.brand` in `src/site.css`).
- On a page, an item has a name and one line under it, no more. Three levels of text (a tag, a
  title, a summary) were turned down as too hard to read. Items get a picture where there is one.
- The loading screen is the count alone, large in the bottom left, on the studio gradient (flat
  orange was tried and turned down).
- The page you are on is in ink in the nav: no orange dot after it.
- No browser-drawn controls: the country code list on the form is our own (`picker` in
  `src/pages.js`), because the browser's looked out of place.
- No filler text: no decorative labels, dates or taglines in the corners.
- They watch what Sloosh credits cost. Quote and ask before any generation.

## The outfits

Three captures by Christoph Schindelar, CC BY 4.0, packed by the original demo's tools. The
licence asks for credit. The owner had the credit line taken off the home page; it now sits on
the design system page (Overview, Credits) and in the README. Do not drop those too. `src/splat/` is that demo's code unchanged but for the recolouring in
`rig-shader.js`, two label notes in `figures.js`, and `HEIGHT` exported from `morph.js`. Its own notes still hold: the captures are hollow shells of different
mannequins, arms do not move apart from the torso, no post effects (they turn black cloth grey),
and nothing says which garment a gaussian belongs to.

Recolouring works round that last one: a garment is a band of heights plus its hue as captured
(colour over brightness, so light and dark folds match and skin, greys and black do not), and a
gaussian that matches takes the new colour at its own relative brightness. During a morph each gaussian takes
the old outfit's rules until the morph's wave has passed it (`recolGlide` in `rig-shader.js`,
which works the wave out again: on WebGPU the morph runs in an earlier shader stage, so a
global set there is not visible to the colour hook; that was tried). WebGL2 hands the hook a slightly different colour, corrected with
a power of 0.7 found by eye (`tune.space`). `?recolour=0` shows the captures as they were.
The demo's labels on the clothes (placeholder product names and prices) are not shown: the
owner wants only the clothes. They are switched off (`callouts.enabled = false` in `src/model.js`,
and `#overlay` is hidden in `src/site.css`) but still made: the show and the close-ups go by a
label's slot to know which piece is picked.

Sloosh was used for the Work pictures and, earlier, for the mesh figure (about 117 credits in
all; `gen/` holds everything that came back, and is not served).

## Working rules

- Every shader exists twice, GLSL and WGSL: in `src/stage.js` and in `src/splat/`. WebGPU is the main path and WebGL2 the fallback. Keep both in step and test
  both (`?device=webgl2`).
- Do not switch the camera's `CameraControls` off to move the camera yourself. Leave it on and
  set `controls.focusPoint` every frame of the move, as the idle camera in `src/model.js` does;
  that keeps it holding the camera where it is put.
- `?noshow` keeps the show off and `?still` stops the figure moving, for looking at one thing.
  To judge a morph, freeze it: `demo.morph.duration = 1e9`, change outfit, set
  `demo.morph.progress`. `window.demo` exposes the stage's parts in the console.
- The Browser pane does not give a hidden page frames at full speed: timings measured there are
  not the page's. Loading and the build-up look slow or stuck until the pane is shown.

## Content

- Work lists the seven case studies on shopos.ai/casestudy; each has a page of its own here,
  written as our work, with the facts and numbers from shopos.ai. SHEIN is first: it is the
  catalog one. Six pictures are made in Sloosh (Nano Banana 2.1 at 2K, 0.756 credits each): SHEIN (a model
  in orange), Celio and sneakers (orange on black; Celio's backdrop was carried on upwards for more
  room above the heads, `gen/work/celio-headroom.py`), Derby (a restyle), ethnic wear (after a
  poster the owner gave) and Crafeed (products and their ads, cropped in). Van Heusen is
  shopos.ai's own blue-sky picture, which the owner preferred. `gen/work/`, `v2/` and `v3/` hold
  what came back, `gen/work/shopos/` the originals.
- Services is cataloging only, and says only what shopos.ai says of it: the line under the
  heading is its description of the service, and the four numbers under it are from the SHEIN
  case study. The 42 logos are the ones on shopos.ai's home page.
- Get in touch has the fields of shopos.ai/contact-sales. It sends nothing yet: it only thanks
  the sender.
