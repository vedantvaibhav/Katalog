# Project notes for Claude

A site for ctrl (renamed 11 Dec 2026; formerly KTLG, catalog@ktlg, and before that Katalog), the
conversion-rate-optimisation studio for product pages in the ShopOS roll-up: a home page that is three captured outfits in 3D in a
gradient studio, and pages (Work and its case studies, Services, Get in touch) that come up over
it, plus a design system page. Built on the PlayCanvas engine.

It is a fork of the splat-fashion demo (github.com/willeastcott/splat-fashion: three captured
outfits as gaussian splats on one rigged figure). The home page is that demo's stage again, at
the owner's request, after two detours: its outfits were first dropped for a generated mesh
figure, which the owner later said they did not like ("I don't like the 3D that we've built").
The git remote still points at the original author's repository; nothing here has been committed.

## v2 reskin (branch v2/reskin, 16 Dec 2026): read this before the rules below

Sai asked for a V2: the branding closer to Ploy (ploy.ai), less fashion-heavy (brands across every
category, CPG included), simpler and more playful, and green rather than orange (many of the brands
are on Shopify). The owner: keep our structure, take only Ploy's design language, recreate pictures
in the new colours with Sloosh or Blender as needed. The name is not final (Sai will give it): ctrl
and the C stay as placeholders. On this branch these override the rules below:

- Colour: the accent is green `#22c55e` (`--green`; small text `--green-ink #15803d`), not
  Shopify's own greens. `--orange`/`--orange-ink` are kept as the old names, pointing at the green.
  Big fills and the chips on the ink pills are lime `--lime #d4f55a`. Panels: `--p-lime #dcf78a`,
  `--p-lilac #e4dcff`, `--p-sky #cfe2ff`, `--p-butter #fbf0a4`, `--p-pink #ffd6ec`.
- **The call with Sai (16 Dec 2026)**: the name is **KTLG** again (capitals), with the owner's K
  (`public/brand/ktlg-mark.svg`, the K from `katalog-mark.svg` in the green; `MARK_PATH` in
  `src/shared/Mark.jsx` and `#mark` in `index.html`); "ctrl" and the C are gone from the site
  (`ctrl-mark.svg` kept, unused; the easter eggs still answer to both). Copy two or three lines a
  section, open to any category (jewellery, protein, skincare, sneakers). The home follows variation
  D of the "KTLG site variations" artifact (Sai leaned toward it; "reduce, way reduce"): the hero
  "Your store should never clock out.", the brands, "Your store launched. Then it stopped." with
  three moves (Watch, Make, Ship), "Outcomes. Done for you." (three numbers), "A team that never
  sleeps." (a night's log, a sample), the work, the band. The takes board, the six-step loop, the
  journal and the audit panel left the home. Green stays for Sai's review (it was not agreed on the
  call). Still open: who buys KTLG.ai (about 8,000). The journal's sixteen pictures were made again
  after the call (Nano Banana 3, 4K, 1.695 credits): one product from each aisle (ring, protein,
  serum, sneaker, perfume, coffee, linen shirt, headphones, lipstick, chocolate, watch, honey,
  handbag, phone, bottle, succulent) on the dot paper with a touch of green
  (`gen/sheets/journal-aisles-sheet.jpg`; the clothes-and-objects set before it is in
  `gen/journal-dots-green/`). The featured card's wide picture is still the phone from before.
  **Then replaced by photos from Unsplash** (the owner, 16 Dec 2026: the generated ones were "still
  so much slop… a bunch of different things. Don't generate; rather, take from Unsplash"): every
  post has its own free Unsplash photo (j01–j32, 1000px squares; none Unsplash+), chosen for what
  the post is about (a photo studio, a shirt rack, a shop window, a shopping cart, an eye, dice,
  slot machines, a warehouse, a factory line…), handed out in display order by
  `src/journal/order.js`; the first, the pink photo studio, is also the featured card's 21:9
  picture. Credits and sources: `gen/journal-unsplash/credits.md`. The generated aisle set and
  its featured phone are kept in `gen/journal-aisles/`. Do not generate journal pictures again.
- **After the call, the owner's pass (16 Dec 2026)**: the top bar's K is a gradient, lime `#c8f25a`
  into green `#169c4a` (the flat green was "horrendous"; `#mark-grad` in index.html, `<Mark gradient>`
  in React, the favicon). Free audit has no icon. The hero: the box shorter, no sentence under the
  line, the line on two lines ("Your store should / never clock out."), no glow (a flat studio, no
  shadows under props), and packed after Ploy's hero: products from every aisle built in Blender
  (`gen/props/build_props.py` models them from primitives; `encode.sh` renders a 4 s turn and encodes
  it to `public/wardrobe/props/<slug>.webm|mp4|webp`; kind `object` in `src/home/layout.js`) with the
  maxi and the trench, all behind the words and bouncing (`prop-bounce`). Every section has a CTA
  (`.sec-cta`, the hero's ink pill). Watch, Make and Ship each show what they do (a page being
  scanned with two notes, nine takes with one ringed, your photo against the take that beat it with
  "Approve and ship"); the outcomes are SHEIN, Derby and Crafeed cards with a picture of what it took,
  two more of the case's numbers and a link into it (all from `src/cases.js`); the night's log has the
  headphones bouncing beside it.
- **The owner's pass after that (16 Dec 2026, Lusion's hero as the reference, "the 3D thing, and then
  I can play around it")**: the hero is a **real-time three.js scene** (`src/home/hero3d.js`, loaded
  in the background only with WebGL2 and no reduced motion, `src/home/webgl.js`; nothing waits for
  it, the splash 2.5 s at most; otherwise the old looped videos, `startProps`). A pile of one shape
  (the K) came between; then the owner: "reverse engineer the first part… their whole physics…
  make a bunch of products… keep the text outside like Lusion". So: **the words sit above the box**
  (`.hero-head`: the line on the left, the two pills at the right, level with its foot; stacked on
  phones) and **the box is only for playing**: 48 products on wide screens (six each of the eight
  Blender GLBs in `public/models/props/`), 24 on phones, each a **Rapier rigid body** colliding by a
  convex hull of its own model (`@dimforge/rapier3d-compat`), no gravity, pulled to a line across
  the box so they heap up and fill it; the pointer is a solid kinematic ball that ploughs through
  with real contacts; a click throws everything near it. Walls in front and behind keep the heap
  shallow. Neutral tone mapping, one shadow-casting key light (desktop). Lusion's own site runs its
  own physics code; ours copies the behaviour, not their code. `window.__hero3d` in dev.
  **"A team that never sleeps."** (the owner: no clock, nothing that looks like dummy data, our
  colour, a plain background, and on the right "a story video playing in 2D" like the loop's
  scenes) is a flat lime panel: the words and the CTA on the left, and on the right a short film
  (`src/home/night.js`, styles `.nf-*` in site.css): six scenes of 4.6 s on our dot grid (reads
  every page; a rival cuts a price; new takes of your best seller; a title rewritten letter by
  letter; the size guide lifted above the fold; a take beats your photo, approved and shipped),
  a bar for each along the top (a tap plays it), the time and line in an ink pill at the foot. It
  plays while on screen, from the first scene; with reduced motion each scene shows its end.
  **No "A sample, not client data." on the home** any more (the owner: "this is gonna go live").
  The last orange on the site was
  `public/work/variations/v01.jpg` (the orange studio, now the lime studio, recoloured round a person
  mask) and `v14.jpg`'s dots (green); the originals are in `gen/variations-orange/`. /loop's ring sits
  still on landing (no shadow, no hover); the scroll zooms and swings it left, then hands over to the
  board, without stepping through the six stages.
- **The hero is the studio now (16 Dec 2026; this replaces the box of products with physics above)**.
  The owner on the pile: "not looking good at all… not able to land that it is more than a fashion
  company". They sent a reference (a soda can floating in a periwinkle studio, a glow in the middle)
  and chose it from four ideas on a test page (`lab.html`, `src/lab/`, dev server only, not built):
  "I want the elements to come from right to left and keep on going in that manner only, not
  everything should be visible. The stand should not be required, it should just come in center",
  and "way more detailed items". So `.studio-box` (`data-studio`) holds `.st-glow`, the `.st-tag`
  pill (aisle and name of the one in the middle) and a **procession** (`src/home/studio.js`,
  `startStudio`, styles `.st-*` in site.css): sixteen loops with alpha, a product then a garment,
  pass from right to left one at a time, each small and soft at the right, big and sharp in the
  middle where it lingers (`STEP` 5.6 s, played at 0.7 speed), small and soft leaving at the left.
  Plain DOM and `<video>`, no WebGL; a loop is fetched only as it nears the box; it stops under a
  sheet and off screen; stills with reduced motion. `window.demo.props.clock = i * 5.6 + 0.3`
  brings item i to the middle. **The background is the reference's** (the owner: "the background
  should be like the reference I gave you"): a deep blue-grey room `#54627c` to `#a6b5d3`, darker
  corners, a grey haze along the top, a wide band of near-white light across the middle leaning 8
  degrees. It is not green: the owner chose it over "our lime" and a white studio. The eight
  products (sneaker, perfume, headphones, serum, handbag, watch, protein tub, lipstick; unbranded)
  are **made in Sloosh**: a picture (Nano Banana 3, 3:4, 2K, 0.756 credits) and a 5 s turn that
  starts and ends on it (Kling 4.5 preview, 1080p, 14.775), on flat `#ccd1de`, cut out frame by
  frame and packed to `public/wardrobe/gen/<slug>.webm|mp4|webp` (960×1200). `gen/hero-turns/`
  keeps the pictures, the videos and the scripts (`turn.sh <slug> [solid]`; rembg, installed with
  the owner's OK). 124.248 credits in all. Known: the protein tub's label shifts as it turns; the
  perfume's clear glass is cut solid with a faint blue tint (fine on this background, shows on a
  pale one); the HEVC files for Safari and iPhones are untested. `src/home/hero3d.js`, `webgl.js`,
  `startProps` and `public/models/props/` are kept, unused.
- **The owner's pass (17 Dec 2026)**: the top bar's links (Work, How it works, The loop, Journal) are
  words only, no icons (Say hi keeps its icon; Free audit had none); the footer's hover icons stay.
  More room between the bar and the first words: a page's headline starts `clamp(60px, 6.6vw,
  112px)` under the bar (was `clamp(44px, 5vw, 88px)`), the home's `clamp(32px, 3.8vw, 60px)`. The
  studio moves quicker and holds longer (`STEP` 5.6 s of which `MOVE` 1.25 s; was a 4.4 s glide) and
  its pill names the aisle only, one word ("Sneakers", "Outerwear"). /loop: the winner no longer
  flies from the wheel's last circle into the board; the wheel keeps it and leaves with the page,
  and the board's control fades and rises in once the board is up (`SHOW_AT` in `Board.jsx`).
  Then: the "Brands we've made sell" label over the logos is gone; the pointer ring (`src/eggs/cursor.js`)
  is green with a lime "SKU" label; the hero's main pill sits on the right ("How it works", then "Audit
  my product page"); **"A team that never sleeps." is off the home** (`src/home/night.js` and the
  `.nf-*`/`.ns-*` styles kept, unused).
  The home's sections have no subtext: the headline and the button only (the owner, 17 Dec 2026).
  **Every page change is the simple fade** (the owner, 17 Dec 2026: "it can be a simple transition"):
  0.5s ease-in-out to and from the home too (`kind = 'fade'` in `page-slide.head.js`; the slide's
  CSS is kept, unused), and Work, a case study and Say hi fade in over the home and fade away going
  home (`sheet-fade-in`/`sheet-fade-out` in site.css; `WAVE`/`LEAVE` 500 in `src/pages.js`). This
  replaces the slide in the Motion rules below. The footer's terminal line has no blinking caret.
- **Shopify's green (the owner, 17 Dec 2026: "make the green more closer to Shopify green only")**:
  this replaces the green above. `--green #95bf47` (the bag's light green), `--green-ink #4a7530`
  for small text (Shopify's dark `#5e8e3e` is under 4.5:1 on white), the K's gradient `#b0d36a →
  #95bf47 → #5e8e3e`, `--lime #c0de85` (chips on the ink pills, the band), `--p-lime #dcecbf`. The
  favicon `public/brand/ktlg-mark.svg` had been an empty file since efd1770; it is the K in that
  gradient again (`?v=k2`). The studio's background is smoothed: eased gradients with many stops
  and a soft-light grain over them, so no bands show.
- **Page changes are a plain cut (the owner, 17 Dec 2026: "quicker, simple cut")**: this replaces the
  fade above. No view transition (`@view-transition { navigation: none; }`), `page-slide.head.js`
  returns at once, and the sheets over the home appear and go with no animation (`WAVE`, `LEAVE`,
  `SWAP` 0). The home's links now start where every page's do (131px at 1440 wide; `#nav` left is
  `--edge + 96.2px`, the pages' `.tb-nav`/`.top nav` no margin: about 32px from "KTLG" to "Work"
  after "too much gap"), so the bar does not jump between pages.
- Every page is white (`--paper #fff`; the owner, 16 Dec 2026: the home's white on every page), with
  light grey cards (`--fill #f3f3f0`); inside a colour panel cards are white. (Light grey `#f2f2ef`
  pages with white cards, after Ploy, came first.)
- **The top bar, every page: one row after Ploy's** (the owner: "don't keep it vertical", then the
  same on every page, then "icons to all navbar items"). The logo, then Work · How it works · The
  loop · Journal, each with its Lucide icon (`src/shared/nav-icons.js`) always shown, then "Say hi"
  (grey pill) and "Free audit" (ink pill, lime icon) at the right; the page you are on sits on a soft
  grey pill. 38px tall, 12px down, so the bar is 62px and the row's middle is the logo's. `.rownav`
  in site.css (the home's `#nav` and the sheets' `.top nav`) and `.tb-nav` in tokens.css (the React
  `TopBar`, which puts the two pills last whatever `NAV`'s order) carry the same numbers; under
  960px the links sit closer. Phones keep Menu; its sheet lists the row's order. Detail pages keep
  only their back link. A page's headline now starts at **(35, 157) at 1440×900** (the bar's 62px,
  then `clamp(60px, 6.6vw, 112px)`; was (35, 134) until 17 Dec 2026; (16, 122) on a phone); this replaces (35, 235) and the stacked nav in the rules below.
- Headlines (page, section, band, footer word, big numbers, the phone menu's links) are **Bebas Neue
  capitals** (the owner picked it from a sheet of free condensed faces; FK Screamer, Ploy's, is
  paid). Everything else stays Geist. `.hd-xl` `clamp(48px, 9vw, 148px)/.86`, `.hd-2`
  `clamp(38px, 5vw, 84px)/.88`; on phones h1 `clamp(44px, 13vw, 64px)`, the band 46px. Still two
  lines at most.
- Colour panels (`.panel .panel-lilac` etc. in tokens.css): a section on one flat colour, 24px
  corners, inside the page's edges; a hairline grid on one becomes white cards. Used on /loop's
  numbers (lilac) and How it works' brands (sky). The band on every page is white (the owner, 16 Dec 2026: "keep this section white"), its dots and lime chip as before.
- The home (16 Dec 2026, rebuilt as a scrolling page; the rail is retired, `src/wardrobe.js` is kept,
  unused). `index.html`: `.home-top` (logo, nav, Menu; scrolls away with the page), `#hero` (white, and in it
  `.studio-box`, the pale lime studio `--studio #f0fac6 → #e2f59c` as **a box after Ploy's hero** (the
  owner, 16 Dec 2026: "can we do exactly like Ploy"): 24px corners, inside the page's edges, from just
  under the top bar to `clamp(100px, 13svh, 128px)` above the window's foot, so the brands peek in
  under it; in its middle a big headline (Bebas `min(10.2vw, 15.5vh)`, up to 196px, thickened with a
  0.022em text stroke: the owner asked for "richer text like this"), one sentence in Geist 500 ink,
  and two pills, "Audit my product page" (ink, lime chip) and "How it works" (white). Round them
  float **the garments rendered in Blender** (the owner, 16 Dec 2026: "use the 3Ds we built before.
  Less of these… these are not the best ones"), playing their loops: `src/home/layout.js`
  `HERO_WIDE` four (the maxi and the trench big at the sides, the liquid puffer and the satin gown
  small above them), `HERO_PHONE` the same four in the corners; a prop is sized by the box's height but capped by its width
  (`cqw`), so a narrow box shrinks them; a little pointer movement on fine pointers, `startProps` in
  `src/home/props.js`). The nav is the row above. Shadows on the home are faint (the owner found them harsh twice),
  then `.home-sheet` (since the call, D's flow above; what follows is the version before it): brands (the label centred, bigger logos
  drifting, non-fashion first), the idea (sky panel: two blocks of the same height holding pictures
  only (the owner): your photo, the trench on the studio's lime, and a board of a hundred takes after
  GitHub's contribution graph, each square the trench set a little differently on its shade, darker
  the closer it came, the winner in green ink with a ring, filled by `src/home/sections.js` from a
  fixed seed; the key and "The winner ships." under the blocks; "A sample, not client data."),
  the loop (butter panel: six step cards, each with a garment's still floating at its top), numbers (lilac: five figures), work
  (three case cards), journal (the front page's first three posts, read at build time through
  `virtual:journal-index`, so the reader's bundle stays off the home), audit (pink panel with the
  button, the maxi's still hanging off its corner and drifting with the scroll, `startDrift`; the
  other panels lost their props), then the band (white) and the footer. Work, a case study and Say hi still open as sheets over the home, which keeps
  its scroll position under them. The sixteen product stills from every aisle, now unused on the home
  (`public/wardrobe/products.json`, `public/wardrobe/products/`), cut from one Sloosh sheet,
  `gen/sheets/products-v2-sheet.jpg`, on flat grey and keyed out; a still floats (CSS), its shadow (light, the owner asked for less) at
  its own base (`foot`, `width` in the json). Full lime behind the products was tried: the green
  products vanished into it.
- Transition from the home: it is "the studio" (the slide) only with no sheet open and scrolled less
  than 0.6 of a screen (`page-slide.head.js`); further down it counts as a page, so a link out of the
  journal section fades like any white page to white page.
- The journal's sixteen still lifes and its featured picture were repainted in Sloosh with green
  where they had orange (`gen/sheets/journal-dots-sheet-green.jpg`,
  `journal-featured-wide-green.jpg`; the orange originals are in `gen/journal-orange/`). A hue
  shift in code was tried first and left orange in the shadows.
- Not yet reskinned: the case study pictures (client work, left as they are), the one-product sheet
  and its variations that How it works and /loop are built on (still the fashion two-piece), the
  audit's result story cards and PNG export (their own dark orange look), /design-system and
  `src/ds/data.js`, the easter eggs.
- Sloosh spent on v2: 6.78 credits (four sheets at 1.695).

## ctrl design rules (source of truth, 2 Dec 2026; 11 Dec 2026: renamed to ctrl, copy from Sai's brief)

**Read this first. It is current, and it wins over anything older below** (the sections after it
are the history: how each rule was arrived at, and what was turned down; there the studio is
still called KTLG). The site today is **ctrl** (was KTLG; 11 Dec 2026: renamed to ctrl, copy
from Sai's brief): a home (vanilla: `index.html`, `src/site.css`, `src/wardrobe.js`,
`src/loader.js`) whose white pages Work, a case study and the contact page ("Say hi") come up
over it (`src/pages.js`), and React pages on the same look (`src/shared/Shell.jsx`,
`src/shared/tokens.css`): /how-it-works (`how-it-works.html`, code still in `src/whatwedo/`;
/what-we-do and /warehouse forward to it), /loop, /audit, /journal and its posts, /design-system.
The rules were read off the pages the owner has reviewed
and shaped: the home, Work, a case study, the contact page, the Journal, a post, the audit. The same
list feeds /design-system's "Copy the rules" button (`src/ds/data.js` `RULES`, `NEVER`, `VOICE`):
change both together.

**Positioning: your photo and its takes (11 Dec 2026: renamed to ctrl, copy from Sai's brief;
was "control and variations", the owner, 2 Dec 2026)**
- The name is **ctrl**, always lower case (was KTLG). The mark is a **C** drawn in the K's manner
  (12 Dec 2026, the owner: "from K has to change to something which is C in that same manner"):
  `public/brand/ctrl-mark.svg` (orange; also the favicon), `MARK_PATH` in `src/shared/Mark.jsx`, and
  the `<symbol id="mark">` in `index.html`. `katalog-mark.svg` (the K) is kept, unused.
- ctrl is **conversion rate optimisation for product pages** ("We make product pages sell more.").
  The footer's line: "Conversion rate optimisation for product pages."
- Nav, everywhere (top bar, phone menu, footer, command palette): **Work · How it works · The loop
  · Free audit · Journal · Say hi**. The loop's address stays /loop, the audit's /audit, the
  contact page /#/contact. What we do moved to **/how-it-works**; /what-we-do (a Vercel redirect
  and a forwarding page) and /warehouse (forwards to /how-it-works#warehouse) keep working.
- A brand's own photo is **what it runs today**: the one to beat, respected. We make **takes** on
  it (hundreds), test them against it with real shoppers, and only a take that beats it ships;
  then it is the one to beat and the loop goes again. If the photo wins, it stays.
- Say: product page, products, photos, takes, your photo, what you run today, beat it, winner,
  the loop. "Control" survives only as a small label inside visuals (chips and tags on pictures)
  and in the loop ring's line "What you run today is the control.". Never: catalog, variations,
  "CRO loop", deep dive, pictures (say photos), bad, tired, stale, dull, generic, broken, fix,
  refresh, outdated, "most brands only…", better than yours. Case studies describe the brief,
  never what a brand lacked.
- Where it shows: the home's hero ("Your best product photo hasn't been shot yet.", button
  "Audit my product page"), How it works' headline ("We make product pages sell more."), the
  loop's ring ("The loop" / "Send one product. We keep testing."), the band ("Say hi" / "Send us
  one product." / "We'll make its first challengers and race them against what you run today."),
  the footer's line, every page's meta description, the free audit ("Get a free product page
  audit."). The journal's article titles, series and post bodies keep their old words (the
  brief); only its chrome changed.

**The pages**
- Name: **ctrl**, always lower case. Every page but the home is white (`#ffffff`), ink `#141414`,
  **Geist only** (one exception: the footer's ShopOS credit is a terminal line in Geist Mono). The home is the studio: one gradient (`#1f0504 → #8f0f08 30% → #cc330a 62% →
  #eb6312`), the garments, cream `#f6efe6` type (also Geist). Orange `#ff5b0f` is the one accent.
- The home: the rail of eight garments, the python wide-legs first (`public/wardrobe/wardrobe.json`),
  one hero line of three lines at most that clears the garment, and one button, "Audit my
  product page", under it (at the foot on phones).
- **The loading screen is a splash, once per visit** (black, ctrl large, only the first letter flickering
  through typefaces, at least 1.6s). `sessionStorage` `ktlg-splash` marks it seen and `<html
  class="no-splash">` skips it. Every other load, coming back to the home included, is a quick
  page transition: never a loading screen.
- The contact page ("Say hi" in the nav, /#/contact): the heading where every page's heading is, under it eight brand logos in
  soft-fill cells (four by two; two by four on phones) with the small grey label "Brands we've
  worked with", their foot level with the form's button; the form on the right, fields one under
  another. Not a list of every brand's name. The form keeps `clamp(24px, 4.4vw, 72px)` of air on
  its right (the owner wanted more padding from the right side). The logos are columns 1–6, so a clear column stands
  between them and the form (columns 8–12). Each logo takes about the same area (`--s`, the square
  root of its shape, times `--u`), a little smaller than before. Every 1.4–3.6s one random cell
  (never the one that just changed) swaps to a brand not on show, from all of `src/brands.js`,
  with a short blur-and-rise (`startBrandSwap` in `src/pages.js`); only while on screen, never
  with reduced motion (the owner, 2 Dec 2026).
- Tokens (`:root` in `src/shared/tokens.css`; the same values in `src/site.css`): paper `#fff`,
  ink `#141414`, body `#5c5c5c`, quiet `#8a8a8a`, hair `#e8e8e8`, fill `#f4f3f1`, fill-2
  `#ecebe8`, pill `#e9e7e3`, pill-on `#d8d6d1`, glass `rgba(244,243,241,.86)` (a soft-fill card
  sets `--pill: #fff`), orange
  `#ff5b0f`, orange-ink `#e24a05` (small orange text on white), band `#f2f1ef`, footer `#151515`.
  Edge `clamp(16px, 2.4vw, 36px)`; page width 1560px; between sections `clamp(96px, 9vw, 140px)`;
  under an intro `clamp(40px, 4.4vw, 64px)`; radius 10px (pictures, soft cards), 999px (pills), 50% (round
  chips and dots); small things nested inside a 10px card take 6px (thumbnails, list rows) and
  inline code 4px. Nothing else: no 8px, 12px or 16px corners.
  Curves: `--ease cubic-bezier(.2,.7,.1,1)`, `--rise (.19,1,.22,1)`, `--swap (.65,0,.35,1)`.

**Type**
- Headlines: Geist 300, sentence case, a full stop at the end, about eight words at most,
  `text-wrap: balance`. Page headline (`h1`, `.hd-xl`) `clamp(32px, 6.2vw, 104px)/0.98`,
  `-0.035em`; section headline (`h2`, `.hd-2`) `clamp(26px, 3.4vw, 56px)/1.04`, `-0.03em`.
- **Two lines at most, at every width.** Measure at 1440, 1280 and 375 before calling a headline
  done. Case `title`s stay under about 44 characters for that reason.
- Card name 19px/1.3 Geist 400 (`.t-card`; 21px on Work). Body 15px/1.55 `#5c5c5c` (`.t-body`).
  Reading copy 17–18px/1.65 `#333`. Meta 13px `#8a8a8a`. Tags 12px Geist 500. **Body copy is
  never under 15px and nothing is under 12px.**

**Top bar** (`.top`/`.logo` in site.css, `.tb-*` in tokens.css: the same numbers)
- In the same place on every page, 18px down (plus the safe-area inset), scrolling with the page
  (fixed on the home). Left: the C mark 26px, orange, and "ctrl" Geist 500 16px, 10px apart. The
  C never moves on hover: a band of light crosses it.
- Right: the nav, stacked, Geist 400 16px/1.3, 7px gaps, grey (`#8a8a8a`; cream at 78% on the
  home). The page you are on is ink with a 5px orange dot 11px to its left. On hover: a 15px
  Lucide icon to the left in the link's own colour, drawn in, and one 1px underline under icon
  and word together, drawn from the right (`src/shared/nav-icons.js`).
  Order: Work · How it works · The loop · Free audit · Journal · Say hi.
- **Detail pages show only a back link** where the nav sits (ink, 16px): a case study
  "← All work", a post "← Journal" (`<Shell back={{ href, label, onClick }}>`), the contact page
  "← Home". No nav, no Menu. The contact page keeps the nav's height so its heading sits where every
  page's does.
- Phones (under 760px, and any window 3:4 or taller): the nav becomes the word "Menu" (Geist 16px) in the same place, opening
  a full sheet: logo and "Close" on top, the links in Geist 300 44px on hairlines, the current
  page in full colour with an 8px orange dot. White over a page, the dark studio over the home.
  The home's `#menu`/`#nav` and the React `TopBar` look the same.

**Where a headline starts** (the owner: "all the headers start in the same place")
- Every page's headline starts at the same left edge as the logo: `x = var(--edge)`, 35px at
  1440 wide, 16px on a phone.
- On a standard page it also starts at the same height: the h1's top-left is **(35, 235) at
  1440×900** on Work, the contact page, Free audit, Journal and How it works (the top bar's 178px, then
  `clamp(32px, 4vw, 72px)`); (16, 76) on a phone.
- A narrower "punched-in" column hangs from the left edge; it is not centred. **The one
  exception is a case study**: the owner asked twice for that page to be centre-aligned, so the
  words on its picture, its story with the side card, and the next case sit in one centred
  1180px column (130px either side at 1440).
- Detail pages keep their own height (a case study's headline on its picture, a post's title in
  its header band). A post keeps the same left edge; a case study is centred (above).
- Measure it: `getBoundingClientRect()` of the h1 once it has risen in (it travels 12px).

**Intro** (`.intro`)
- A 12-column grid. Headline on the left, columns 1–7. Subtext on the right, columns 9–12,
  `align-self: end` so it is level with the headline's last line, 38ch at most, body copy.
- A headline with no subtext takes the full width.
- **Subtext only where it earns its place**: Work, the Journal and the Free audit have none. Cut a
  subtext that only says the headline again.
- `clamp(32px, 4vw, 72px)` above the headline (32px on phones). Stacked on phones.
- Where a section has a picture beside its headline (/loop's human check), the picture goes in
  the right column above the subtext; the subtext still ends level with the headline.

**Cards** (Work `.case`, journal `PostCard`, /loop's loops, /how-it-works' outcomes)
- Picture 4:3, radius 10px, `object-fit: cover`, on the soft fill `#f4f3f1`.
- What it is sits on the picture as **glass tags**, 12px in from the top left: a light frosted
  glass `rgba(244,243,241,.86)`, `backdrop-filter: blur(10px) saturate(1.4)`, ink Geist 500 12px,
  padding `7px 11px 6px`, **no border** (`.img-tag`; `.shot .pill` in site.css).
- Under it: the name with an arrow at the right end of its line, then one line. No number above
  the name, no second link inside the card.
- Hover: the chromatic split (`src/shared/rgb-hover.js`: `.case`, `.next`, anything marked
  `data-rgb`; the card picture is clipped with `clip-path: inset(0 round 10px)` so its corners
  stay round through the lean-in and under the hover canvas), the picture leans in to `scale(1.02)` over 0.5s, the arrow turns from grey to
  orange. Fine pointers only, and not with reduced motion.
- Three to a row, two on tablets, one on phones. **No hover effect on a big full-width picture.**

**Reading pages** (a case study, a post)
- The picture (or the post's soft-fill header band) runs the full width; every word sits in one
  fixed column of 1180px, centred on a case study, hanging from the left edge on a post (a post's sits on the 12-column grid). The story on the left (62–68ch), a sticky column beside it:
  a case study's side card on the right (one big soft-fill card, columns 9–12: the facts, then
  on a field of the band's dots "Want this for your brand?", one line and the "Book a call" pill
  across its width; the owner asked for "a big, richer card"); a post's contents and audit card on
  the left. The next case study or read, then the band. Only the back link in the top bar.
- /audit (the owner, 2 Dec 2026: "make it full… it doesn't feel like a drop… way too much text"):
  the headline at the page's left edge, then two columns on the full page width. The drop on the
  left (columns 1–7, about 60%): one full box (`.au-drop`, 460–640px tall) that takes a click
  anywhere and files dropped anywhere on the page, lighting while they are dragged (orange
  dashes, a warm fill, a slight lift, "Let go to add them."); inside only an icon, "Drop in 6
  to 30 product photos.", the "Choose pictures" pill and "Stays on your device"; under the box,
  outside it (the owner), "Or start with a sample" and two sample projects as soft-fill cards with three of their pictures, a name with
  an arrow and a count ("Campaign pictures", the case studies' 8; "One product, nine looks", cut
  from `catalog.jpg` by `src/loop/pics.js`). On the right (9–12), floating free, "Or send your store
  link. We'll reply in 24 hours." with two fields one under the other and the "Send my audit" pill; the same air
  on its right and the same one-column gap as the contact page's form, and set at the foot of the
  drop's height so its button's foot is level with the drop's (`--drop-h`, never shorter than
  the form). Under 900px they stack, the
  URL form under a hairline.

**Buttons, links, tags**
- The button: a near-black pill (`#141414`, 52px tall, Geist 500 16px, padding `0 7px 0 24px`)
  with an orange arrow chip (38px round). Hover: `#000`, the chip slides 3px and its arrow runs
  out of the right side and back in from the left (`run-through`, 0.55s; the owner asked for it
  on "Book a demo", and every pill with a chip has it). One per view
  (`.band-cta` + `.band-chip`; `.cta-pill`, `.send`, the home's `.cta-a` in site.css). Never an
  orange button on the orange studio.
- Inside a flow (the audit): `.btn`, a plain ink pill, and `.btn-ghost`, white with a hairline.
- A text link: "↳" and the words, 15px ink, a 1px underline 4px below that turns orange on
  hover (`.cta`; `.link` in site.css).
- **Pills are light grey with black text, everywhere** (the owner, 2 Dec 2026: "grey, light
  grey… black text"). A small label: `--pill`, ink 12px Geist 500 (`.tag`; `.pill`; white on a
  soft-fill card, which sets `--pill: #fff`). Chips: soft fill, `--fill-2` on hover, **`--pill-on`
  with ink 500 when picked** (`.j-chip`, `.tr-chip`). Never an ink pill with white text; the only black pills are
  the buttons. No rings, no borders.

**Band and footer**
- Every page but the contact page ends on the band (`.band`, `clamp(560px, 92vh, 880px)` tall,
  `#f2f1ef`): a field of dots (`src/shared/dot-field.js`: faint grey squares, about 7% lit in
  orange, ink, pink, violet, blue and green, three out and three in every 90ms, none behind the
  words), and centred on it a 13px label "Say hi", "Send us one product." in Geist 300
  `clamp(44px, 5.6vw, 92px)` (40px on phones; a page may pass its own line: `<Shell band="…">`),
  one line of 17px ("We'll make its first challengers and race them against what you run
  today."), and the "Book a call" pill.
- The footer: dark, edge to edge, no card and no glow, on a slight blackish gradient (`#1e1e1e` at
  the top, `#141414` at 45%, `#080808` at the foot; the owner asked for it). The words on the left (the
  mark, "Conversion rate optimisation for product pages.", the year), the nav on the right, a
  faint, **sharp** ctrl (`min(26vw, 44vh)`, 16% white, letter-spacing 0.03em: the owner wanted it
  "a bit more spaced out") along the foot, and bottom right the ShopOS star
  (`public/brand/shopos-mark.svg`, from the shopos-landing-pages project) as **a terminal
  line, `~/ctrl $ product of ✳ shopos labs`, in Geist Mono with a blinking orange caret**: the
  prompt in orange, the star in the line's own cream, never orange (the owner, 5 Dec 2026, picked
  option F of eight; ShopOS said once; "ShopOS Labs", no "AI"), linking to shopos.ai, as far from the bottom as from the right (`--edge` both ways); on phones it
  sits on the right above the ctrl, 44px tall. No Design system link and no
  Back to top (the owner took both out). It is `position: sticky;
  bottom: 0` under the opaque `.sheet`, so the page lifts off it.
- The footer snap (`src/shared/foot-snap.js`): 160ms after the scrolling stops in the last
  stretch, the page settles on the whole footer or back off it. Mouse and trackpad only.

**Motion**
- **Between pages** (the owner, 2 Dec 2026): **to or from the home's studio, the slide; from one
  white page to another, a simple fade.** Smooth, not snappy (the owner, 12 Dec 2026: "make sure
  that the transitions are not that snappy"). The slide: the new page up from the bottom over the
  old one, 0.7s, `cubic-bezier(.22, 1, .36, 1)`, a soft shadow on its edge, the old sinking back a
  little (0.7s, `cubic-bezier(.45, 0, .2, 1)`). Home to a page and any page to Home both slide; going home from Work or the contact page
  (sheets inside the home document) the studio, garments and hero rise up over the sheet
  (`body.home-rising` in site.css; the old springy `wave-out` is gone). Between white pages (Work,
  How it works, The loop, Free audit, Journal, the contact page, a case study, a post): a 0.5s
  ease-in-out fade. Home to Work or the contact page keeps the sheet rising (`wave-in`, 0.7s); Work
  to the contact page and back, a 0.25s swap (`SWAP`, `LEAVE`, `WAVE` in `src/pages.js` match the CSS).
  `src/shared/page-slide.css` and `page-slide.head.js` hold it; `vite.config.js` (`page-slide`)
  puts both inline in every page's `<head>` (a stylesheet added later is too late for the first
  frame). A click on a site link notes `from|to|time` in `sessionStorage` (`ktlg-from`; `studio`
  is the home with no sheet open, everything else `paper`); the arriving page picks `slide` or
  `fade` from it. Where the browser transitions between documents itself it is told the kind (a
  view transition type; `:active-view-transition-type(fade)` styles the fade); elsewhere the page
  does it itself (`html.slide-in` / `html.fade-in`) and leaves `data-moved` on `<html>` (test
  with it). The React pages' entry script is in the `<head>` with `blocking="render"` and
  `mount.jsx` renders with `flushSync`, so a page is there when it moves in (`hold-first-frame`
  in `vite.config.js` puts the attribute back after the build). None with reduced motion.
- Rise (`src/shared/Rise.jsx`, `.rise`): 12px, 0.4s, 40ms apart, once.
- Pinned scroll scenes (the wheel, the board, the weeks, Warehouse keeps and smarter): the
  scroll sets a target and the scene glides to it on its own clock, an exponential ease with
  `TAU = 0.45` s. Never tie a scene one-to-one to the scroll.
- Every scene has a still for reduced motion. Anything that illustrates rather than reports
  carries the tag "A sample, not client data." ("Sample pictures, not client data" over a grid).

**Phones** (check 375×812, 390×844, 360×740; and 768×1024)
- No sideways scroll. Headlines from 32px and still two lines at most. The home's hero line is
  three lines at most (`clamp(22px, 7vw, 46px)`).
- Everything tapped is at least 44px tall. Small links get there with padding taken back by a
  negative margin, or an unseen `::before`, so nothing moves (`.tb-logo`, `.tb-menu`, `.tb-back`,
  `.cta`); footer links are 44px rows.
- A pinned scene puts the picture above and the words below on white: never words over a
  picture. Its arrows are 44px.
- Fields are 18px (no zoom on iOS), with the right keyboard (`type`, `inputmode`,
  `autocapitalize`), a label above, and an error in words under the field in orange-ink.
- The footer snap and the chromatic split are off on touch. The home's rail steps on a sideways
  drag, a swipe up or down, and a tap on the corner garment.

**Never**
- Toasts. A centred column (hang it from the left edge). A border on a tag pill. Blur on the wordmark. Bebas capitals, or any second typeface,
  on a white page. The paragraph on the left with the headline on the right, or the paragraph
  under a page headline. A headline of three lines. A number above a card's name. Playful
  stickers, or decorative labels and dates in corners. A hover effect on a big full-width
  picture. An orange button on the studio. Naming an outside agency, framework or its numbers.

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

## The puffer on the stage (branch home-puffer, an experiment, 30 Nov 2026)

The owner asked to experiment with the home page: the mannequin and its three outfits taken off,
and a tie-dye puffer jacket built in Blender put in the middle of the stage instead. On this
branch `src/model.js` loads `public/models/puffer.glb` (5.5 MB) into the same gradient studio:
no splats, rig, outfit pills, labels or show (`src/splat/` and the outfit packs are left in
place, unused). The jacket floats and sways; drag to go round it, the pitch goes a little under
it. `Stage.update(spot, 0.1, false)` drops the shoe shadows (no feet) and the long standing
shadow (`stage.cast.strength = 0`), leaving a soft one under it.

The jacket is made in the session folder's `puffer-jacket/` (not in this repo): `build_puffer.py`
builds it in Blender, `animate.py` sets the Blender loop, `bake_export.py` bakes its procedural
tie-dye into vertex colours and exports the GLB. The site's copy has KHR_materials_transmission
taken out of the zip tape and cord tips: the stage has no see-through pass and PlayCanvas
complained of a missing scene colour map. PlayCanvas notes learnt here: a light component's
`type` is the string `'directional'` (the numeric constant is silently ignored and no light is
made); the glTF loader turns vertex colour on for every material by itself. The light is a
near-neutral studio environment (a warm one turned the white jacket peach) with a white key
casting the jacket's own shadows, a warm floor bounce and a rim.

## The wardrobe (branch home-wardrobe, an experiment, 30 Nov 2026)

The owner approved the puffer test, then asked for the home page to become a horizontal scroll
through 15+ garments on ghost mannequins, animated rather than draggable. On this branch (cut from
home-puffer's uncommitted state; that state is kept as `wardrobe/home-puffer-approved.patch` in the
session folder) the 3D stage is gone from the home page: `src/model.js` only starts the loader,
the pages and `src/wardrobe.js`. PlayCanvas, `src/stage.js` and `src/splat/` are left in the repo,
unused by the home page.

- Each garment is a seamless loop rendered in Blender with a transparent background, shipped as
  `public/wardrobe/<slug>.webm` (VP9 with alpha: Chrome, Edge, Firefox), `<slug>.mp4` (HEVC with
  alpha: Safari and everything on iOS) and `<slug>.webp` (first frame, the poster).
  `public/wardrobe/wardrobe.json` lists them in rail order with title, fabric, motion and the
  backdrop gradient (top, bottom).
- One studio gradient sits behind every garment (`#backdrop`, the home's `--studio`): the owner
  did not want the backdrop to change from garment to garment. (Each garment file's META still
  names a backdrop, unused.)
- The rail goes round for ever, one garment at a time, after a reference the owner sent (a
  Pinterest pin of a puffer shop, 1 Dec 2026): the next garment waits small and sharp in the
  bottom-right corner; a step sends the one in the middle off to the top left (shrinking,
  fading, blurring) while the corner one grows into the middle and the one after it appears in
  the corner. Back runs the same path in reverse. Any scroll gesture on either axis is exactly
  one step, however long (trackpad inertia is ignored until a pause or a fresh swipe); drag,
  swipe, the arrow keys and a tap on the corner garment step too. The earlier rail with blurred
  slivers of the neighbours at both edges was replaced by this. The backdrop does not change per
  garment, though the reference's does. Only the garments in the middle, the corner and just
  gone are loaded; only the one in the middle plays.
- No caption: the pill at the foot (back, count, name, on) and the fabric and motion line above it
  were taken off at the owner's request (1 Dec 2026). The names still label each slide for screen
  readers.
- Ten garments (1 Dec 2026): tie-dye puffer, trench, satin gown, bomber, jersey maxi, liquid
  puffer, wide-legs, jacquard roll-neck, spiral midi, hood puffer. The daisy knit ("like some
  bodybuilder is wearing it"), patchwork puffer, fleece, tee, parka and hanger long-sleeve were cut
  (too many puffers among them). Their videos are in the session folder's `wardrobe/retired-site/`.
- Garment notes from the owner's review: the trench used to walk in place and its fronts and
  buttons crossed with each stride, so it turns instead; every jacket's forearm used to bend
  backwards at the elbow (a sign error in the sleeve helpers, now fixed); the tie-dye was too
  plain and too still (now a bold cobalt and lilac spiral, floating and leaning); the dresses are
  framed closer; the satin is less mirror-like; nothing should show inside a neckline.
- The hero line is two lines at most (a `<br>` in the markup, `white-space: nowrap`), small, and
  no italic, with a plain Geist body line under it (`.hero-body`). One action: "Audit your
  catalog" is a near-black Geist pill with an orange arrow chip; "↳ See the loop" is an underlined
  cream text link beside it. (An orange pill on the orange studio blended in; the Bebas CTA text
  was turned down.)

### 1 Dec 2026: KTLG, white pages, a new loader (supersedes older notes above where they differ)

- The name is **KTLG** (Katalog without its vowels), in capitals; "catalog@ktlg" is gone from the
  site. Terminal prompts read `ktlg:~$`.
- The loading screen is after sort-office.com: black, KTLG in the middle with its letters
  flickering through the site's faces (`src/loader.js`), settling, then a quick fade. The old
  terminal line and big count on the studio gradient are gone.
- Every page but the home is white, laid out after zypsy.com: Geist only, big light sentence-case
  headlines (no Bebas capitals on the pages), a short paragraph in columns 1–3 beside the headline
  in 5–12 (`.intro`), cards with a black tag pill, hairlines, soft-fill cells, "↳" text links, a
  near-black pill button, an orange band to get in touch and a white footer at the foot. The nav
  on the pages is a small stacked list top right. The React pages (/loop, /audit, the journal
  reader) follow the same spec (`src/shared/tokens.css`).
- Work and the Journal were one thing to the owner: the posts are cards on Work (after the case
  studies); /journal redirects to Work and /journal#/<slug> still reads a post. Journal is out
  of the nav.
- Page transitions are quick: the sheet up in 0.56 s, away in 0.52 s, a 0.15 s swap, things
  rising 14 px over about half a second.
- /loop opens with the wheel (`src/loop/Wheel.jsx`), after offmenu.design: the loop's stages
  as round pictures on a ring round one small line, turning as you scroll; then the ring swings
  out into a wheel far bigger than the screen (its middle off to the right) so one stage at a
  time is in place, the next rising from below. Pinned (sticky). (Five stages in the second
  pass, six one-line stages with the words on the left since the third; see below.)
  As on offmenu.design (measured), the scroll sets a target, one stage per stretch of scrolling,
  and the wheel glides to it on its own clock (exponential ease, time constant 0.45 s), so each
  stage holds and then slides. At the end the wheel eases back and fades as the page moves on. The three.js orbit hero it replaced is gone (`Hero.jsx`, `orbit.js`).
- No toasts anywhere (`toast()` in `src/eggs/util.js` does nothing); the idle "the loop is still
  running" counter is gone.
- The owner's second pass (1 Dec 2026, evening):
  - Rail: eight garments, the trench first; the tie-dye puffer and the jacquard roll-neck were cut
    (videos in the session folder's `wardrobe/retired-site/`). The jersey maxi is nudged right
    (`NUDGE` in `src/wardrobe.js`), its body sat left of centre.
  - Loader: KTLG large, only the K changing: a new typeface every beat (never the same twice
    running), cream, orange on every fifth change only (the owner: orange, and not every time). It
    changes on a span inside a fixed slot, so T, L and G never shift; no line under it. Then the
    black wipes up (0.6 s) as the hero rises. The count was dropped.
  - Hero: one big light Geist line behind the garments (`#rail` is z-index 2 above `.hero-line`);
    the body line was cut. The way in sits bottom left: "Audit your catalog" as a bigger pill,
    "↳ See the loop" under it. Hovers ease over ~0.45 s (the arrow runs through its chip, the
    link's underline draws in).
  - Nav on the home: smaller; on hover the label scrambles (the design system's ScrambleText).
    Logo smaller.
  - Every nav link (home, pages, React TopBar) shows a small Lucide icon beside it on hover, drawn
    in, in the link's own colour, with an underline under icon and word together
    (src/shared/nav-icons.js; inlined drawings, ISC). The K mark never moves or turns
    on hover; a band of light runs across it instead (masked to /brand/katalog-mark.svg).
  - The home's headline is Geist 500 (the owner wanted it thicker).
  - Band at the foot of every page: orange, "Start your loop.", a ring of twelve round work
    pictures turning slowly behind it (90 s), two hairline circles, the ink "Book a call" pill.
  - Footer: dark, large, a full-width KTLG, held under the page (`position: sticky; bottom: 0`
    under `.sheet`) so the page lifts off it at the end.
  - Get in touch: the top bar shows only "← Home" (no nav) but keeps the nav's height, so the
    heading sits exactly where every page's heading does (top left). Under the heading, every
    brand we've worked with as a plain three-column text list (from src/brands.js); on the right
    the form, fields one under another. (Since 2 Dec the list is eight logos in soft-fill cells:
    the owner found 42 names too much, "you've just named a bunch of things". See the last
    section.) Turned down: the form centred in a narrow column, and
    playful sticker notes and garments in the margins.
  - /loop is one story in few folds: wheel → "Run a loop" → proof → band → footer. The pitch and
    the pinned four moves (`Moves.jsx`, gone) were cut ("what is it supposed to tell?"); their
    words now live in the wheel's five stages: you send one product, we set the goal, the loop
    makes the pictures, it tests them where you sell, it remembers and goes again. Each picture
    sits twice round the ring (ten circles), so a step is one circle and stage 5 is followed by
    stage 1 again. Swung out, the circle sits left (centre at 34% of the width) and the stage's
    words sit on the right, never over a circle (the owner disliked words cut by a picture and
    the caption under the circle), with the arrows under them; on phones the circle is above and
    the words below on white. The simulator has its own goal pills (More sales / More eyeballs;
    the drop and refresh outcomes are gone), 40 variants, no chart, and fits one screen.
  - /audit: the drop zone is the one big thing (text only: "Drop 6 to 30 product images", a line,
    "Choose pictures"); the sample card became a text link under it.
  - The footer's KTLG is `min(43vw, 70vh)` in `src/shared/tokens.css` (27vw spanned only 60% of
    the width; the vh cap keeps the footer shorter than a 680px-tall window so it can stay put).
  - Between documents (home, /loop, /audit, the reader): cross-document View Transitions, the
    old page lifts and fades, the new rises (site.css and tokens.css carry the same block).
- The owner's third pass (2 Dec 2026):
  - The logo and the nav sit at the same place on every page, the home included: logo top-left
    18px down (26px mark, "KTLG" Geist 500 16px), nav a stacked list top-right 18px down (Geist
    16px): Work, The loop, Audit, Journal, Get in touch. The home's big right-hand nav is gone.
  - Every intro: the headline on the left (columns 1–7) and the subtext on the right (9–12),
    level with the headline's last line; stacked on phones. Turned down along the way: the
    paragraph left with the headline right, and the paragraph under the headline. Less space
    above the headline than the Zypsy start (about 32–72px). Glass tags on pictures have no border.
  - Home hero: three lines at most, Geist 400 (bigger and heavier so it holds its own beside the
    pill; "…product and / build it into autonomous / loops of cataloging."), clear enough to
    stay mostly clear of the garment, with "Audit your catalog" just under it. "See the loop"
    was cut. The loader stays at least 1.6 s.
  - Tags sit on the pictures as glass pills. (`.pill` is the small tag; the band's button is
    `.cta-pill` — sharing one class once blew the tags up to button size.)
  - The journal is its own blog again (/journal), not merged into Work.
  - Get in touch: the heading, the form under it.
  - Band: after a reference the owner sent (a light grid of small rounded squares, a few lit in
    colour), "Start your loop." sits on a field of dots (`src/shared/dot-field.js`, canvas): faint
    grey squares, about 7% lit in orange, ink, pink, violet, blue and green, three going out and
    three lighting every 90 ms (the owner wanted it faster; keep the colours, not white), nothing lit behind the words. It replaced an ASCII torus,
    which replaced a ring of photos.
  - Footer: dark and edge to edge (no rounded card, no orange glow: the owner's reference was
    only a starting point), all the words on the left, the nav on the right, a smaller faint KTLG, sharp (no blur)
    along the foot. The home's nav items are spaced 7px apart (same on every page).
  - Transitions: view transitions 0.16 s out / 0.28 s in; the sheet up in 0.42 s, away in 0.4 s.
  - Still to come from the owner: a reference for the band, a rethink of "Run a loop" (they don't
    yet understand it), and better pictures (Sloosh generation allowed, quote credits first).
  - The React pages (third pass): `src/shared/Shell.jsx` `TopBar` uses `.tb-*` in tokens.css, the
    same numbers as the home's `.top` (checked pixel for pixel at 1440×900); `.intro` is the
    headline-left rule; `.img-tags` / `.img-tag` put tags on a picture (proof cards on /loop,
    journal cards); the band mounts `dot-field.js` in a `<canvas>`; the footer is `.foot-card`.
    Rise staggers 40 ms.
  - /journal: `src/journal/Index.jsx` is the front page again (the headline, the first post as a
    large featured card, the rest three to a row); the redirect to Work is gone. Journal is in
    every nav (a post's own top bar aside; see the Journal note under 2 Dec below).
  - The wheel on /loop has six stages of one line each (send one product; one goal; Sloosh makes
    every picture; two AI checks and a person approve; they compete where you sell; the Warehouse
    remembers, the loop goes again), twelve circles round the ring. Swung out, the line sits on
    the left (columns 1–5) and the circle on the right (centre at 66% of the width), neighbours
    passing above and below on the right only.
  - /audit's drop zone has icons: an upload icon over the line, and three small facts under the
    button (JPG, PNG or WebP; 6–30 pictures; stays on your device).
- Work is a grid of thumbnail cards (three to a row, two on tablets, one on phones), not full-width rows.
  Since 2 Dec: just the title and the cards: no subtext, no "Case studies" heading or "What we do"
  link, and no number above each card's name (the owner found them unnecessary).
  Every card picture on the site has the chromatic split on hover (src/shared/rgb-hover.js, WebGL;
  the owner asked for it on all cards): Work's cards, the next case study, and anything marked
  `data-rgb` (not a case study's big full-width picture: no effect there) (journal cards, What we do's cards, the loop's case cards).
  Cards also share the journal's lean-in (scale 1.02) and an arrow that turns orange.
- A case study's page follows Ramp's customer stories (the owner's reference): the picture full
  width with the headline (the case's `title`) and three numbers on it, then the story in a reading
  column on the left (a lead line, The brief, What we did, The result) and the facts with a "Book a
  call" card in a sticky column on the right, then the next case study. Its top bar shows only
  "← All work" (body.on-case hides the nav). The picture is full width but every word (hero copy,
  story, facts, next case) sits in one centred 1180px column, for easy reading.
- Near the end of every page the scroll settles on the footer or back off it (src/shared/foot-snap.js,
  for the home's sheet and the React pages, Lenis included).
- /audit: headline only, no subtext (the URL door's headline carries its promise), in a narrower
  1180px column.
- Headlines are two lines at most, everywhere, at every width (the owner's rule). A headline with no
  subtext takes the full width; the big sizes come down on phones (hd-xl from 32px, h1 from 30px);
  case `title`s are kept to about 44 characters so they fit two lines on a phone.
- The React pages (the loop, the audit, the journal, the design system) were warmed into the
  home's studio: `src/shared/tokens.css` puts a fixed `--studio-deep` gradient (the studio,
  deeper at the foot so orange words stay legible) behind them, `night` is the dark ember
  #1f0504 rather than near-black, and `.btn` / `.btn-ghost` are pills like the home's.
- The garments are made in the session folder's `wardrobe/` (not in this repo): `kit.py` (numpy
  garment geometry baked to point caches, fabric shaders, studio light), one `garments/<slug>.py`
  per garment, `queue.sh` renders and `encode.sh` encodes into this repo, `manifest.py` writes
  `wardrobe.json`. The two puffers come from `puffer-jacket/` via `puffer_variant.py`.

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

## The loop with CRO, What we do with the Warehouse (2 Dec 2026)

The owner folded an earlier round's pages (its zip: /cro, /cro/factory, /cro/routines, /warehouse,
/deep-dive, 22 blog posts) into KTLG in KTLG's own look, then found The loop, CRO, What we do and
the Warehouse told the same story several times and merged them into two pages: "the loop and
CRO merge into one, and the Warehouse and What we do merge into one, because What we do is the
bigger land on which the Warehouse comes." Copy rules: sentence case, one idea a screen,
headlines about eight words at most, never name the CRO agency the material was researched from,
its clients or its numbers; KTLG's own proof only (the case studies in src/cases.js).

- Nav (every page, and the footer): Work · What we do · The CRO loop · Audit · Journal · Get in touch.
- /loop, "The CRO loop" (src/loop/), rebuilt 2 Dec 2026, then the owner's pass the same day
  (supersedes the earlier flow): the ring, all twelve circles inside the viewport on landing
  under the top bar (the owner: "all the items visible properly… moved a little bit up"), its
  opening words small inside it under the orange label "The CRO loop"; six stages, each circle
  an animated scene (`Scenes.jsx`), **drawn with our dot grid, not thin lines** (the owner, 5 Dec
  2026: the simple scan lines "don't look good at all"): a faint field of dots behind every scene;
  Send's scan is a band of orange dots reading down the picture (no corner brackets, no scan
  line); Live's bars are columns of dots, the winner's orange; Again's loop is a ring of dots and
  its shelves dotted rows. Their pictures are the sixteen variations (Make, Check, Live, the
  shelf) and the sheet's looks where a picture travels on (Send's control, Again's winner); after stage 6
  one picture, not the whole circle, lifts out and stays on screen all the way down to the
  centre of the pinned board (`hand.js` is the state the wheel and board share), where it lands
  as the one control with **"One control. Three hundred variations." under it, inside the pinned
  scene** (no separate headline section; the picture never crosses the words); scrolling then
  changes the text under the board: 3 variations beside the control → 300 → 40 → 8 → 1, **the
  orange count right beside its one line as one centred pair** (count above the line on phones;
  the owner found the count at the far left "very disconnected"): "Make three variations of
  it." / "Then three hundred." / "Two AI checks and a person pass forty." / "Eight go live
  against your control." / "One beats it. That one ships."; as the winner steps forward the grid
  behind it blurs and fades away. The board's big pictures are real images cut inside the
  sheet's gutters, covering a 10px frame (a pale band at the edges was the "roundness issue").
  Then "Tested where you sell", **centred, every logo in its own brand colour** (`platforms.js`;
  simple-icons CC0, a four-colour Google G, the envelope in ink); "Loops already running." with
  the five stats only; band
  "Put it on repeat." Gone at the owner's word: "Then it runs again.", the SHEIN and Derby cards
  and the closing pair of buttons after the stats ("the band is more than enough"), and every
  "An illustration, not client data" tag on this page (the owner's instruction wins over the
  tag rule here). `/loop?still` shows the reduced-motion stills.
- /what-we-do (src/whatwedo/), rebuilt 2 Dec 2026, then the owner's pass the same day: "Catalog
  conversion / rate optimisation." alone (no subtext: "everything should be included in the main
  header") with the audit pill; "What you get" as three rows, a name and one line on the left
  (no "↳ See how…" links: the owner cut them) and a composed picture on the right
  (`Visuals.jsx`: hundreds of variations with the control and a ringed winner; a new control on
  a schedule; ready before launch day); a bridge line ("All three run on one memory…"); the
  Warehouse (`#warehouse`), told as one chain (the owner: "explained a bit more nicely so that it
  all connects"): headline, the subtext "It remembers what you tested and what won, so every
  round starts smarter than the last.", then one pinned six-step story (`Story.jsx`) whose every
  line picks up the last one's noun (every SKU → its control and variations → each test → its
  winner → the traits winners share → the next round), under a trail of six links (SKU → Control
  and variations → Tests → Winner → Traits → Next round; behind you ink, the current one with
  the orange dot), with one garment, the trench, and its ringed winner carried through all six;
  the brands; band "Give it something to remember." Gone: the SHEIN numbers, the engines, the
  separate Warehouse sections (`Keeps.jsx`, `Traits.jsx`, `Smarter.jsx`). The 300 tiles are a
  canvas with a small proportional radius (10px would turn 15px tiles into dots).
- /cro and /warehouse are tiny pages that forward to /loop and /what-we-do#warehouse (cro.html,
  warehouse.html), so old links keep working. Journal posts link to /loop.
- Journal: 32 posts in three series (Conversion factory 12, Under the hood 10, Brands and
  pictures 10), a series filter (`/journal?series=…`), code highlighting with copy buttons
  (src/journal/highlight.js). Some posts quote more case-study numbers than the five headline
  ones; all are from src/cases.js.
- **Journal pictures: sixteen still lifes with our dot grid** (the owner, 5 Dec 2026: the ASCII
  covers "look so shit… the polka dots are something that we do… generate something out of it").
  Made in Sloosh as **one 4x4 sheet** (Nano Banana 2.1, 4K, 1.695 credits; `gen/sheets/
  journal-dots-sheet.jpg`), cut along its white gutters into `public/journal/j01–j16.jpg`
  (about 965px square). Warm off-white paper, soft daylight, the dot grid printed in every one,
  orange used sparingly, no text or people: two polaroids (one marked orange), a kraft box, linen,
  a glass of water, a prism, a floating sneaker, an orange sweater, a lantern, perfume, silk,
  seven small objects, a tee stack, a gift box, a phone with one orange tile, confetti dots from
  an envelope, a shoebox. `posts.js` hands them out in `THUMB_ORDER` (the phone first, it holds
  the featured card's wide crop), so no two posts near each other share one. Tags on them are
  white (`.j-photo .img-tag`); a tag's icon is orange-ink everywhere. The ASCII covers are gone.
  The featured card (21:9 from tablets up) has its own picture, made for that shape at 4K (one more
  generation, 1.695 credits: the phone with its one orange tile on dotted paper, the phone right of
  centre), served as `public/journal/featured-1800.jpg` / `featured-3200.jpg` through a
  `<picture>` (`srcset`); a 965px sheet cut stretched to 1900px read as blurry (the owner). On a
  phone the card is 4:3 and takes the post's own picture.
- **Variations of the one product** (the same day, one more 4x4 sheet, 1.695 credits, with
  `catalog.jpg` as the reference so the model and the sage two-piece stay the same;
  `gen/sheets/variations-sheet.jpg` cut into `public/work/variations/v01–v16.jpg`, 820px wide,
  4:5): orange studio, city street, neckline close-up, black spotlight, white cube, golden grass,
  mirror selfie, flat lay, rooftop sky, terracotta wall, peach portrait, beach, greenhouse, our
  dot backdrop, mid-century chair, back view. They make the "three hundred variations" read as
  many settings of one product: What we do's wall (three tiles in five; the winner and the new
  control are v01, the orange studio; the rounds behind it v10 and v06) and the CRO loop's board
  (every tile is the one product now: the sheet's looks plus the sixteen, whole and closer; the
  other brands' case-study crops left it). To cut a sheet: `cut_sheet.py` finds the gutters (it
  lived in the session scratchpad; any gutter-finding crop will do).
- Journal, the owner's pass (2 Dec 2026):
  - The front page is the headline only, no subtext ("only headers, no subtext", and a little more
    explanatory than "Journal."): "How pictures sell, and how we test them." Then the series chips,
    the featured card and the grid.
  - Every journal card has one hover (the reference for the Work cards too): the picture scales to
    1.02 over 500 ms and the arrow beside the title turns orange; the featured card has the arrow.
  - A post's top bar is the logo and, in the nav's place, only "← Journal" (no nav, no Menu on
    phones: "just going back is more than enough"). It is a Shell option, `<Shell back={{ href,
    label, onClick }}>` (`.tb-back` in tokens.css, ink 16px, underline drawn from the right), so
    other React pages can use it. It returns in place to the front page, keeping `?series=`.
  - The post page follows Ramp's blog posts (the owner's reference), in KTLG's look: a soft-fill
    header band edge to edge (breadcrumb "Journal › series", part and read time, the title, the
    dek, in columns 1–7; the cover or a garment as a rounded 4:3 card with its glass tag in 8–12);
    then a sticky column in 1–3 (Copy the link, In this article, a small soft-fill "Audit your
    catalog" card with the ink pill) beside the read in 5–11 (18px on wide screens); then the next
    read, the band, the footer. Phones: the title then the cover, the contents fold above the read,
    the audit card after it.
- /audit: under the drop zone, "Or drop your URL." (src/audit/UrlDoor.jsx): validates and thanks,
  sends nothing yet (the owner's choice; a TODO marks the POST).

## The consistency pass and the mobile audit (2 Dec 2026)

The owner asked for the pages they had shaped to be taken as the source of truth, written down as
rules, and the rest brought in line, with a full audit on phones. The rules are the section at the
top of this file and `src/ds/data.js`. What changed:

- **The home, by the lead the same day**: the python wide-legs are the first garment on the rail
  (the session folder's `wardrobe/manifest.py` ORDER; `wardrobe.json`: wide-pants, trench,
  satin-dress, bomber, maxi-dress, puffer-gloss, swirl-dress, hood-puffer), and the loader became
  a splash shown once per visit (an inline script in `index.html`'s head adds `no-splash` to
  `<html>` when `sessionStorage` has `ktlg-splash`; `.no-splash #loader` in site.css; `skip()` in
  `src/loader.js`; `src/model.js` sets the flag). Checked at 375 wide: first visit shows it,
  a return does not and the hero is simply there.
- **Three more by the lead, the same day, for "all the headers start in the same place"**:
  Get in touch's form is columns 8–12 and bigger (`.ask .field` padding `12px 14px 10px`, label
  14px, inputs `clamp(20px, 1.6vw, 24px)`, the button 58px with a 42px chip: the owner found it
  too small and its fields too far apart); /audit's section is a plain `wrap` whose children are
  1180px at most, so the h1 starts at the page's left edge (centred, it started at x=130); a
  case study's `.cs-hero-copy`, `.cs-body` and `.next` hang from the left edge instead of the
  centre. Measured after them at 1440×900: Work (35, 235), Get in touch (35, 235), Audit
  (35, 235), Journal (35, 235), a case study (35, 551), a post (35, 296); the form's foot and the
  logo grid's foot are level. At 375 wide every one of those headlines starts at x=16, the
  standard pages at y=76.
- **Get in touch**: the 42-name text list became eight logos (`CONTACT_BRANDS` in `src/pages.js`:
  SHEIN, Celio, Van Heusen, Calvin Klein, Tommy Hilfiger, Gap, Myntra, AJIO) in soft-fill cells,
  `.brand-list` four by two. `.ask-left` is a column with the heading at the top and the logos at
  the foot, so the grid's foot is level with the form's button (the h1's top-left is still
  (35, 235) at 1440×900). The logos' height is set in px: a percentage `max-height` was not
  honoured in the phone layout and Gap's tall logo spilled out of its cell. The form now says
  what is wrong under a field in words (`say()` in `src/pages.js`, `.field.bad`, `.err`), and its
  fields carry `autocapitalize`, `inputmode` and `enterkeyhint` for phone keyboards.
- **The phone menu on the home and its pages** was still the 30 Nov build's orange Bebas "MENU"
  pill and a dark sheet of Bebas capitals. It is now the React `TopBar`'s menu: the word "Menu" /
  "Close" in Geist where the nav sits, the logo, the links in Geist 300 44px on hairlines, the
  current page with the orange dot; dark with the studio's glow over the home, white over a page
  (`body.menu-open #nav`, `#menu` in site.css; the button's markup lost its `<i>` and `.brand`). The owner
  saw it and said to keep it (2 Dec 2026).
- **Phones, everywhere**: the home's hero line is three lines, not four (`clamp(22px, 7vw, 46px)`,
  balanced). 32px above a page headline on the home's pages too (it was 56px there and 32px on
  the React pages). Tap targets of 44px: the logo, Menu, the back links and "↳" links by padding
  with a negative margin or an unseen `::before` (nothing moves); footer links as 44px rows; the
  journal's chips, contents rows, Copy buttons and breadcrumb; the audit's remove buttons and URL
  fields; the country code and its list; `.btn` and the small audit pill. Nothing under 12px:
  `.tag`, `.pill`, the journal's loop label, the audit's SKU chips and palette values (the values
  are listed under the bar on phones). A post's title starts at 32px, as every headline does on
  a phone (it was 38px). `.sheet` is at least a screen tall, so the audit's quiz and scan no
  longer show a strip of the footer under them on a phone.
- **Touch**: the footer snap is off on touch screens (`(hover: none) and (pointer: coarse)` in
  `src/shared/foot-snap.js`): a finger resting mid-drag looks like the end of a scroll, and the
  snap would pull the page from under it. The rail takes a swipe up or down as one step
  (`touch-action: pinch-zoom` on `#rail`; the page does not scroll, so that is what a thumb tries
  first), as well as the sideways drag and the tap on the corner garment. The React pages
  show Menu instead of the stacked nav in any window 3:4 or taller, as the home's pages already
  did (so a headline starts at the same height on both), and on any touch screen under 1024px
  (the nav's links are 21px tall); the home's pages show two cards to a row there.
- **/design-system**: what it says is current (`RULES`, `NEVER`, `VOICE`, `PAGE`, `SCALE`,
  `MOTION`, `PIECES` in `src/ds/data.js`; "Copy the rules" hands out the rules, the nevers and
  the voice), and Components opens with today's pieces live on a white panel (`.ds-day`). What it
  looks like is not: it still wears the night look and Bebas headings in `.ds-night`, and its
  "night kit" (`src/shared/ui/`) is used by no other page. A re-skin to white is a rewrite of
  `src/ds/App.jsx` and `parts.jsx` and was left for a pass of its own.
- **/loop and /what-we-do** were being brought in line when the owner asked for both to be
  restructured, so that work stopped part-way. Done before the stop, in `src/loop/`: the proof
  cards became the site's card (kind as a glass tag, name with an arrow, one line; no "↳" link
  inside); "Loops already running." lost its subtext; the human check became the intro rule
  with its picture in the right column; the wheel's words moved to loop.css (16px and 15px in
  the ring on phones, a stage's line 24px so the longest stays on two lines); `.lp-mt-12` is the
  shared `clamp(40px, 4.4vw, 64px)`. In `src/whatwedo/`: the outcome cards lost their number tags
  and inner links and took the card's name-with-arrow and 1.02 lean-in; the engines lost their
  numbers; the trait chips lost their rings; tags are 12px everywhere. Not audited on phones
  after that: both pages are due a fresh audit once rebuilt.
- Not checked in a browser: reduced motion (the stills were read in code only), and real touch
  (taps and swipes were mouse clicks and synthetic pointer events in the pane's phone emulation).
- Post titles are content, and many run past two lines (the longest, 82 characters, is four
  lines on a phone and on a desktop): the two-line rule holds for page and section headlines;
  either shorten the titles or accept posts as the exception.

## The C, the loop's scenes and a sharper product sheet (12 Dec 2026)

- The mark is a C in the K's manner (see the rules at the top). The splash flickers the c.
- /how-it-works' Warehouse: the words rise in with the shelf (`Story.jsx` panel), and on wide
  screens the pin starts up under the intro (`.ws` margin-top -9svh, tied to `.ws-box`'s 10svh).
- /loop's wheel scenes: the dot field is fainter (grey .05, lit dots at half), the goal switch is
  smaller, the losing bars are faint ink dots, the main card of a scene has a soft shadow. Send's
  product and Make's source are whole cells of the sheet (`pics.js` --p9, --p10), not 4:5 windows.
- /loop's board: the count and its line never move (the owner: "when we change the numbers, the
  whole thing sort of moves"): the count's box is three figures wide, the line's cell as wide as
  the longest line (hidden sizers in `Board.jsx`). The count runs 3 → 300 → 40 → 8 → 1 (`LEVELS`).
- `public/work/catalog.jpg` is now 2232 x 3999, made again in Sloosh from the old sheet (Nano Banana
  2.1, 4K, 1.695 credits, the owner's go-ahead): same model, product, poses and grid. The 4K original
  is `gen/sheets/catalog-4k.jpg`, the old sheet `gen/sheets/catalog-orig-1116.jpg`.

