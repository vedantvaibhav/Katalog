# The v2 home: a scrolling homepage with a floating hero

Branch `v2/reskin`, 16 Dec 2026. Follows the v2 reskin (green, grey pages, Bebas headlines, colour
panels; see the v2 section at the top of `CLAUDE.md`).

## Why

The reskin kept the old structure: the home is one fixed screen, a rail of one product at a time,
and every other part of the site is a click away. The owner wants the home to work like Ploy's
(ploy.ai): a proper homepage that tells the whole story in short sections (the idea, the loop, the
numbers, the work, the journal, the audit), each a taste that leads to its own page. The 3D
products and garments we have are good enough to dress a page, not good enough to be the page, so
they move from the centre of the stage to props scattered around the sections.

## Goals

- A home that scrolls: hero, then one short section per part of the site, then the band and the
  footer, the same as every other page ends.
- Every section leads somewhere: How it works, The loop, Work, a case study, the Journal, the
  Free audit, Say hi.
- The hero is a still composition (the owner picked B): the headline and the button, with several
  products and garments floating around them. No rail.
- Playful, after Ploy: colour panels, white cards, props that overlap a panel's edge.
- Brands across every category, not only fashion.

## Non-goals

- No new pages, and no change to the pages the sections lead to.
- No new Sloosh or Blender generation in this pass: the sixteen product stills and the eight
  garment loops we have are the props. (If a section turns out to need a picture we lack, quote it
  first.)
- The name stays a placeholder (ctrl and the C).

## Anti-goals (would make it a failure even if it works)

- A long page of text: every section is one headline, one line at most, and something to look at.
- Props that cover words or a button, at any width.
- A heavy home: the journal reader's bundle (about 690 KB with every post) must not load on the
  home.
- Breaking what already works: Work, a case study and Say hi still open over the home with the
  sheet, and the address (`#/work`, `#/work/shein`, `#/contact`) still works.

## Approaches

The hero (asked, the owner picked B):
- A. Keep the rail at the top, stepping on its own; the page scrolls under it. Keeps the motion
  the owner liked, but one prop still carries the whole first screen.
- **B. A floating composition: the headline and the button with several props around them. Picked:
  simpler, more playful, and no single picture has to be good enough to carry the page.**

How the home is built (my call; the owner talks outcomes):
- **Vanilla, in `index.html`, as now.** The home's sections are plain markup and `src/site.css`,
  which already carries every token. The Work, case study and contact sheets, their address and
  the sheet animations stay as they are in `src/pages.js`. Work's cards reuse the card markup
  `pages.js` already writes from `src/cases.js`. Chosen: least moved, nothing that works breaks.
- A React home on the Shell, like /loop. Would reuse the React band, footer, `Rise` and the
  journal's cards, but the Work, case and contact sheets live in the vanilla home document;
  mixing the two in one page, or moving those sheets out, is the bigger job for no gain the
  visitor sees.

## The page, top to bottom

```
┌─ HERO (full width, the pale lime studio, about one screen) ───────────────────┐
│ ctrl                                              Work · How it works · …     │
│                                       ○ headphones          ○ coffee          │
│ YOUR BEST PRODUCT                 ○ sneaker                                   │
│ PHOTO HASN'T BEEN                              ◎ trench (garment loop)        │
│ SHOT YET.                               ○ serum             ○ lamp            │
│ [ Audit my product page → ]     ○ can                                         │
│                                                     ○ bear                    │
└───────────────────────────────────────────────────────────────────────────────┘
  grey page from here on
  BRANDS WE'VE MADE SELL   one slow drifting line of logos, non-fashion first

┌─ THE IDEA  (panel, sky) ──────────────────────────── → How it works ──────────┐
│ YOUR PHOTO, AND A HUNDRED TAKES ON IT.                                        │
│ [your photo]  [take][take][take][take][TAKE ✓ winner][take]…                  │
└────────────────────────────────────────────── ○ prop over the corner ─────────┘

┌─ THE LOOP  (panel, butter) ───────────────────────── → The loop ──────────────┐
│ SEND ONE PRODUCT. WE KEEP TESTING.                                            │
│ [Send] → [One goal] → [Make] → [Check] → [Race] → [Again]   six white cards   │
└───────────────────────────────────────────────────────────────────────────────┘

┌─ NUMBERS  (panel, lilac) ─────────────────────────────────────────────────────┐
│ LOOPS ALREADY LIVE.   [50%] [88%] [114%] [5.2] [5,000+]   white cards         │
└───────────────────────────────────────────────────────────────────────────────┘

  WORK: three case cards (SHEIN, Celio, Van Heusen), "↳ All work"   (no panel)
  JOURNAL: three posts as cards, "↳ All posts"                      (no panel)

┌─ AUDIT  (panel, pink) ────────────────────────────── → Free audit ────────────┐
│ GET A FREE PRODUCT PAGE AUDIT.   one line   [ Audit my product page → ]       │
│                                       ○ ○ a few props spilling off the panel  │
└───────────────────────────────────────────────────────────────────────────────┘
  BAND (white panel, dots, "Send us one product.")  ·  FOOTER
```

### Hero

- The pale lime studio (`--studio`) full width behind the first screen only; below it the page
  is grey (`--paper`) like every other page.
- The headline and the button where they are now: the headline at the left edge in Bebas,
  "Audit my product page" under it. It keeps the rule that every headline starts at the left
  edge, so it is not centred as Ploy's is.
- About seven props on wide screens: five or six product stills and one or two garment loops
  (the garments play as they do now, muted and looping). They sit to the right of and around the
  headline, at different sizes (bigger nearer the middle), never over the words or the button.
  Each floats on its own clock (the stills' float already exists), with a soft shadow under it.
- A little movement with the pointer on fine pointers: nearer props move more than farther ones.
  Nothing on touch, nothing with reduced motion.
- On phones: the headline and button on top, four props in the space under them.
- The splash still shows once a visit and waits for the hero's props.

### Props down the page

- The other products peek over the corners of the panels (half over the panel, half over the
  grey), one or two per panel, never over a panel's words. On a phone, at most one per panel.
- As the page scrolls each prop drifts a little against the page (a gentle parallax, eased, never
  a scene tied one-to-one to the scroll). Still with reduced motion.

### The idea (→ How it works)

- "Your photo, and a hundred takes on it." (or close; two lines at most).
- Drawn without any new picture: one product still as "your photo", then a row of the same still
  on different panel colours, angles and sizes as its takes, one ringed in green as the winner.
  Tagged "A sample, not client data."
- "↳ How it works" link.

### The loop (→ The loop)

- "Send one product. We keep testing." (the loop page's own line).
- Six white cards in a row (two rows of three on tablets, a column on phones), each a short name
  and one line, from the loop's six stages: send one product; one goal; we make the takes; two AI
  checks and a person approve; they race where you sell; it remembers and goes again.
- "↳ See the loop" link.

### Numbers

- "Loops already live." and the five numbers /loop shows (from the case studies), counting up
  once as they arrive, on white cards on the lilac panel, the same as /loop.

### Work (→ Work, a case study)

- "Pages that kept getting better." (Work's headline), three case cards (SHEIN, Celio, Van
  Heusen) exactly as on Work, three to a row, each opening its case study over the home.
- "↳ All work" opens Work.

### Journal (→ Journal, a post)

- "How photos sell, and how we test them." and three posts as the journal's cards (picture, glass
  tag, title with arrow, one line), linking to `/journal#/<slug>`.
- Only those three posts' front matter is read: the journal's reader and every post's body stay
  off the home.

### Audit (→ Free audit)

- "Get a free product page audit." and one line, the button, and a few props spilling off the
  panel, as if just dropped in.

### Band and footer

- The same band (white panel, dots, "Send us one product.", Book a call) and the same dark footer
  as every page.

## What changes in the code

- `index.html`: the home's sections under the hero, and a band and footer for the home.
- `src/site.css`: the home scrolls (`html, body` no longer `overflow: hidden`); the hero, the
  props, the sections and the panels.
- The top bar on the home scrolls away with the page, as it does on every other page.
- `src/wardrobe.js` and the rail are no longer used by the home (kept in the repo, like
  `src/splat/`). A small new script places the hero's props and the down-the-page props, floats
  them, plays the garment loops only while on screen, and runs the pointer and scroll drift.
- `src/pages.js`: while a sheet is open the home behind it does not scroll, and going home brings
  you back to where you were. The "home rising" animation lifts the hero and the sections, not
  the rail.
- `CLAUDE.md` and the design rules: the home is a scrolling page; the rail is retired.

## Calls made in the write-up (check these)

- A case study opened from the home keeps its "← All work" back link, which opens Work, as it
  does today.
- Leaving the home for another page slides, as it does today, while the hero is on screen. Once
  the hero has scrolled off and the grey sections are showing, it fades, as it does between two
  grey pages. (`page-slide.head.js` counts the home as `paper` in that case.)
- The journal section shows the journal front page's first three posts, with the same pictures
  they have there. This needs a small list of every post built ahead of time, without the post
  bodies, because a post's picture comes from where it sits in the full list.

## Left to the builder

- Which product goes where, the exact sizes and the float timings, judged on screen at 1440, 1280,
  375 and 768.
- Which brand logos lead the line (non-fashion first, from `src/brands.js`).
- The exact headline and one-line copy for the idea and audit sections, within the copy rules (say
  product page, takes, your photo, beat it; never "variations", "catalog", "fix").
