# Project notes for Claude

A site for catalog@ktlg (formerly Katalog), the catalog studio in the ShopOS roll-up: a home page that is three captured outfits in 3D in a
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

## New clothes (branch new-clothes)

The owner wants better clothes than the captures, on the same stage. A generated outfit goes
through `gen/new-clothes/`: a look made in Sloosh on the mannequin (front, then back and side views
from it), a 3D model from the four views (Hunyuan 3D 3.1 Pro won against Rodin Gen-2.5: truer
colour, crisper pockets), `mesh-to-points.py` samples the model's surface into coloured points in
the figure frame, `project-views.py` recolours them from the four generated views (below), and
`pack-outfit.mjs` packs them into `public/morph-*/` beside the captures,
with the original demo's own blocks and pairing order (`build-morph.orig.mjs`, recovered from the
git history) so a morph between a capture and a generated outfit pairs like the captures do.
Each point is a flat disc on the surface; there is no view-dependent colour. For clarity the
sampler keeps only surface seen from outside (the models carry a mannequin body under the
clothes, which showed through as white specks), gives a garment's inside faces the outside's
colour, and evens out colour flecks from the texture; the owner judged the first pass not clear
enough. The figure entry
(`generated(...)` in `src/splat/figures.js`) takes the joints and anchors the packer prints.
`?look3=<name>` tries any outfit in the third place. On this branch the three looks are all
generated and replace the captures (`figureOrder`): the cobalt chore jacket (`cobalt_01`), a
black bomber with raw denim (`bomber_01`, the owner's pick of two fronts, B) and a navy soft suit
with a knit polo (`suit_01`, also B). Check side views before the 3D: both of the bomber's came
back facing the same way, so its left view is the other one mirrored (`bomber-left.jpg`; the
original is `bomber-left-wrongway.jpg`). Cobalt's two side views both show its left side too
(the projection mirrors one, `view-right-mirrored.jpg`).

The owner asked to push quality. The model's texture is soft, so `project-views.py` takes each
point's colour from the views themselves (1536 x 2752, about 0.7 mm a pixel): it cuts the figure
out of each view, fits the points' outline to it (scale, stretch, offset, and which way a side
view faces; the other views' scale is held to the front's), lines each view up locally by
matching 32 px blocks of a drawing of the points against the photo (the model's hems and edges
sit up to 20 px off the photo's), blends the views by how squarely each point faces them, sets
aside a view's colour that is plainly another garment's, and gives points no view sees squarely
the colour of the nearest one that is (within 20 mm). Run from `gen/new-clothes/`:
`python3 -I -W ignore project-views.py work/<o>-hunyuan.points work/<o>-proj.points <front>
<back> <side> <side> --preview work/<o>-proj.png`, with the views `look-b view-back view-left
view-right-mirrored` (cobalt), `bomber-b bomber-back bomber-left bomber-right`, `suit-b suit-back
suit-left suit-right` (.jpg); then `clean-edges.py` (below) and `pack-outfit.mjs` on its
`-clean.points` (delete the outfit from both `meta.json` first). Both need scipy (`pip install
--user scipy`).
`quality-before-after.jpg` shows the chests before and after. Tried and dropped: a per-channel
colour match between views (turned the pale head blue), cutting the backdrop out locally (took in
the halo round the figure), thicker discs and ignoring colour at depth steps (no change).

The owner then asked for the fringe, the collars and the quality fixed on all three ("just not
there"). The fringe was two things, found by drawing the points close up from the stage camera's
side (a test drawing must sort all its splats by depth at once, or far points show through):
the model is one skin, so it joins a jacket's open edge to the tee with a wall (12 mm deep on
the chore jacket, 25 mm and overhung on the bomber), which no view looks at; and beside every
edge the model's own texture is a smear of both garments, so the views' true colour there was
"disagreeing" with it and being set aside. `clean-edges.py` (after `project-views.py`, before
packing) settles both by the shape instead of the texture: a point is judged against the
well-coloured points level with it (its own layer), a point between layers takes the layer on
top's colour in shadow (a jacket shows its own inside there), nothing a view says is used within
7 mm of a wall 3 mm deep or more, and a deep wall has its top's colour handed down it. That
also cleaned the hems, the collars' edges and undersides, and the cuffs. Run from
`gen/new-clothes/`: `python3 -I -W ignore clean-edges.py work/<o>-proj.points
work/<o>-clean.points`, then pack the `-clean.points`. `stage-edges.jpg` is the stage after.
Tried and dropped there: widening the untrusted band to 14 mm (the layers are not told apart
that far off, and tee bled onto the jackets), and a rule for sloping bevels (found next to none).
What is left is in the shape, not the colour: collars and lapels are lumpy, the bomber's wall
has holes where the sampler found it hidden, and at a jacket's bottom corner the model's cloth
can reach a centimetre past the photo's and takes a pale patch. The grey strip down the
bomber's near edge is its zip tape, from the photo, and is right. A cleaner source mesh is the
way past those, and costs credits (quote first).

For that cleaner mesh, what a model costs per outfit from the four views (quoted on the canvas
"Katalog new clothes: cleaner 3D (pricing)", wf_01M8KETCR83GABN9W816Y4A4PY): Tripo H3.1 4.5
(6 with detailed texture), Rodin Gen-2.5 6, Hunyuan 3D 3.1 Pro 7.875 (the one in use), Meshy 7.1
18, Hi3D 3.0 30 at "quality" (over 130 at "master"). Colour comes from the photos now, so only
the shape matters. Rodin's shape was tried for nothing, on the cobalt model already paid for
(`cobalt-rodin.glb` through the whole pipeline): its collar is no cleaner and its edges are
worse (`rodin-vs-hunyuan.jpg`, Hunyuan above, Rodin below). Tripo H3.1 was then run for all
three at the owner's word (13.5 credits; `*-tripo.glb`, which need `YAW=90`): it shuts every
jacket (no opening over the tee, in shape or texture) and its collars are no cleaner
(`tripo-vs-hunyuan.jpg`: in each row Hunyuan's collar, Tripo's collar, Hunyuan's chest, Tripo's
chest). Not packed; the stage keeps the Hunyuan models. So neither cheap model beats Hunyuan
here. `make-points.sh` runs the three conversion steps for one model.

The collars were never a matter of shape. Drawn with no colour, lit from the normals, the
Hunyuan collars, lapels and polo are smooth and clean: what read as lumps was blotched colour.
A collar's top (and a shoulder's, a shoe's) tilts away from all four views, so they see it at a
slant and lay stretched, uneven colour on it, and the fill beside it copied whole points of
every brightness the views had laid nearby. `clean-edges.py` now evens those: the more slantwise
a point was seen, the more it takes its layer's median colour, and a filled point is mostly that
median too; walls are told from the turn averaged over each point's eight nearest, for cleaner
lines. `stage-collars.jpg` is the stage after. Look at the bare shape before blaming it (and
before spending on another model): a model's shape and its colour fail separately. What is
still rough: the jagged line where a collar meets the tee at the neck with no wall between
them (clearest on the bomber), and the edge step takes about three minutes an outfit.

## catalog@ktlg (branch catalog-at-ktlg, 30 Nov 2026)

Saitec, the studio's founder, asked for a rebuild renamed **catalog@ktlg**: mystical, mobile-first,
21st.dev and Codrops-style effects, a catalog audit, Easter eggs and a journal. Where his ask and
the notes above differ, his ask is the newer one. Positioning, never "creative services": we take
your product, deconstruct it into a goal (more sales, more eyeballs), build it into autonomous
loops of cataloging, and hand back outcomes (a refresh, a new drop, or several hundred image tests
at once). Never criticise a brand; no outside framework or agency names.

The home keeps the 3D stage untouched, with a split-text hero line, a typing terminal on the
loader and new nav; Services became "What we do." New React + Tailwind pages, one Vite entry each,
on a night palette (the studio after dark):

| Path | Entry | Code |
|---|---|---|
| /loop | `loop.html` | `src/loop/`: three.js orbit hero (lazy), pinned four moves, the loop simulator |
| /audit | `audit.html` | `src/audit/`: images analysed in the browser (nothing uploaded), six taps, Wrapped-style story cards, PNG export |
| /journal | `journal.html` | `src/journal/` reads `content/journal/*.md` (front matter + `:::loop` and `:::stat` blocks); posts at `/journal#/<slug>`; `_`-files are dev-only |
| /design-system | `design-system.html` | `src/ds/`; the old generator `gen/build-ds.py` is retired (running it would overwrite the page) |

Shared: `src/shared/` (Shell, copy.js with the positioning, tokens.css, mount), the component kit
`src/shared/ui/` (ShimmerText, ScrambleText, SplitReveal, NumberTicker, Marquee, SpotlightCard,
BorderBeam, EmberBackground, GridBeams, MagneticButton, OrbitRing, Terminal, StoryProgress,
shapes), Tailwind theme in `tailwind.config.js`. Easter eggs in `src/eggs/` (plain JS, every page):
type "ktlg" or press ` for the terminal, Cmd/Ctrl+K palette, Konami code for night shoot,
`window.ktlg.help()` lists the rest. Phones load the 500k outfits.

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
