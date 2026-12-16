// What the design system page says: the rules, the tokens, the sections. The Markdown the
// "Copy the rules" button hands out is made from RULES, NEVER and VOICE, so the page and the
// copy never drift apart. These are the rules the owner has settled (2 Dec 2026), read off the
// pages they reviewed: the home, Work, a case study, the contact page, the journal, a post, the audit.
// Renamed to ctrl on 11 Dec 2026. The same list is in CLAUDE.md ("ctrl design rules"); change both together.
export const SECTIONS = [
    ['overview', 'Overview'],
    ['voice', 'Name and voice'],
    ['colour', 'Colour'],
    ['type', 'Typography'],
    ['motion', 'Motion'],
    ['shapes', 'Shapes'],
    ['components', 'Components'],
    ['mark', 'Mark'],
    ['imagery', 'Imagery'],
    ['credits', 'Credits']
];

export const RULES = [
    ['White pages, one studio', 'Every page but the home is white (#ffffff), ink #141414, set in Geist only. The home is a scrolling page on white: the pale lime studio as a rounded box after Ploy’s hero, a big headline, one sentence and two pills centred in it and four of our Blender garments floating round them, then colour panels (brands, the idea, the loop, numbers, work, journal, audit), the band and the footer. Green #95bf47 is the one accent, used sparingly.'],
    ['Headlines', 'Geist 300, sentence case, a full stop at the end, about eight words at most. Page headline clamp(32px, 6.2vw, 104px)/0.98, -0.035em; section headline clamp(26px, 3.4vw, 56px)/1.04, -0.03em. Two lines at most at every width: measure at 1440, 1280 and 375.'],
    ['Logo and nav', 'One row on every page, after Ploy’s: the K mark 26px and “KTLG” in Geist 500 16px, then Work, How it works, The loop and Journal, each with its 16px Lucide icon always shown, Geist 15px, grey; then “Say hi” (grey pill) and “Free audit” (ink pill) at the right. 38px tall, 12px down; the bar is 62px. The page you are on sits on a soft grey pill. Phones: Menu.'],
    ['Detail pages', 'A case study, a journal post and the contact page (Say hi) show only “← back” where the nav sits (← All work, ← Journal, ← Home). No nav, no Menu.'],
    ['Where a headline starts', 'Every page’s headline starts at the logo’s left edge (the page edge: 35px at 1440 wide) and, on a standard page, at the same height (235px down at 1440×900: Work, the contact page, Free audit, Journal, How it works). A narrower column hangs from that left edge, never centred, except a case study’s, which is centred. A case study’s headline sits on its picture and a post’s in its header band, in its centred column.'],
    ['Intro', 'A 12-column grid. The headline on the left in columns 1–7; the subtext on the right in 9–12, level with the headline’s last line, 38ch at most. A headline with no subtext takes the full width. Subtext only where it earns its place: Work, the Journal and the Free audit have none. 32–72px above the headline: clamp(32px, 4vw, 72px). Stacked on phones.'],
    ['Cards', 'The picture 4:3, radius 10px, on the soft fill #f4f3f1. What it is sits on the picture as glass tags (light frosted glass rgba(244,243,241,.86), blur 10px, ink 12px, no border). Under it the name with an arrow, and one line. No number above the name. On hover: the chromatic split (data-rgb, src/shared/rgb-hover.js), the picture leans in to 1.02 over 0.5s, the arrow turns orange. Three to a row, two on tablets, one on phones. No hover effect on a big full-width picture.'],
    ['Reading pages', 'A case study and a post: the picture or header band full width, every word in one fixed column (1180px): centred on a case study, hung from the left edge on a post. The story on the left (17–18px/1.65, 62–68ch), a sticky column beside it (facts and a call card; or the contents). Only the back link in the top bar.'],
    ['Buttons and links', 'The button is a near-black pill (52px, Geist 500 16px) with an orange arrow chip (38px); on hover it deepens and the chip slides 3px. A text link is “↳” and words with a thin underline that turns orange. Pills are light grey with black text: a small label is #e9e7e3 with ink 12px, no border; chips are soft-fill pills, grey (#d8d6d1) with ink when picked. Only buttons are black.'],
    ['Band and footer', 'Every page but the contact page ends on the band: “Send us one product.” (or the page’s own line) centred on a field of dots (#f2f1ef, about 7% lit in orange, ink, pink, violet, blue, green, three changing every 90ms), the label “Say hi”, one line (“We’ll make its first challengers and race them against what you run today.”) and the “Book a call” pill. Then the footer: dark, edge to edge, on a slight blackish gradient (#1e1e1e → #080808), the words on the left (“Conversion rate optimisation for product pages.”), the nav on the right, a faint sharp ctrl along the foot spaced a little open, and bottom right the ShopOS credit as a terminal line, “~/ctrl $ product of ✳ shopos labs” in Geist Mono with a blinking orange caret (the one place a mono face is used). No Design system link, no Back to top. It waits under the page; near the end the scroll settles on it or back off it (not on touch screens).'],
    ['Motion', 'Smooth and quiet. Between pages: to or from the home’s studio a soft slide (the new page up over the old, 0.7s); from one white page to another a 0.5s ease-in-out fade (page-slide.css, inline in every head). Things rise 12px over 0.4s, 40ms apart, once. A pinned scroll scene sets a target and glides to it on its own clock (time constant 0.45s). Every scene has a still for reduced motion. Anything that illustrates rather than reports says so: “A sample, not client data.”'],
    ['Phones', 'No sideways scroll. Headlines from 32px and still two lines. Body copy 15px or more, nothing under 12px. Everything you tap is 44px tall. “Menu” opens a full sheet of big light links; back-link pages have none. In a pinned scene the picture is above and the words below, never over each other. Fields are 18px with the right keyboard, and say what is wrong in words.'],
    ['Tokens only', 'Colours, spacing and curves come from the tokens: src/shared/tokens.css for the React pages, src/site.css for the home and its pages. The same values in both.']
];

export const NEVER = [
    'Toasts.',
    'A border on a tag pill.',
    'Blur on the wordmark.',
    'Bebas capitals, or any second typeface, on a white page.',
    'The paragraph on the left with the headline on the right, or the paragraph under a page headline.',
    'A headline of three lines.',
    'A centred column: a narrower column hangs from the left edge. (A case study is the one exception: its 1180px column is centred.)',
    'A number above a card’s name.',
    'Playful stickers, or decorative labels and dates in corners.',
    'A hover effect on a big full-width picture.',
    'An orange button on the orange studio.',
    'An ink pill with white text: pills are light grey with black text (grey when picked). Only buttons are black.',
    'Telling a brand its photos are the problem. The photo it runs today is the one to beat, with respect.'
];

export const VOICE = [
    ['Say', 'Conversion rate optimisation for product pages. We make product pages sell more.', 'Never', 'Creative services.'],
    ['Say', 'We make takes on the photo you run today and race them against it; only one that beats it ships.', 'Never', 'Your photos are bad, tired or stale, or ours are better.'],
    ['Say', 'Product page, products, photos, takes, what you run today, beat it, winner, the loop.', 'Never', 'Catalog, variations, deep dive, fix, refresh, outdated, or “most brands only…”.'],
    ['Say', 'Room to grow. Next moves. What to test next.', 'Never', 'What a brand gets wrong.'],
    ['Say', 'The idea, in our own words.', 'Never', 'A framework, agency or thinker by name.'],
    ['Say', '5,000+ SKUs a month, from the case study it belongs to.', 'Never', 'A number rounded up, or one we cannot point to.'],
    ['Say', 'One idea a screen, in sentence case, in about eight words.', 'Never', 'A subtext that only says the headline again.']
];

// The white pages: src/shared/tokens.css (:root) and the same values on #page in src/site.css.
export const PAGE = [
    ['Paper', '--paper', '#ffffff', 'Every page but the home'],
    ['Ink', '--ink', '#141414', 'Headlines, names, buttons, tags'],
    ['Body', '--body', '#5c5c5c', 'Body copy, a line under a name'],
    ['Quiet', '--quiet', '#8a8a8a', 'Meta, nav links not chosen, arrows at rest'],
    ['Hair', '--hair', '#e8e8e8', 'Hairlines, the 1px grid'],
    ['Fill', '--fill', '#f4f3f1', 'Behind pictures, soft cards, chips'],
    ['Band', '.band', '#f2f1ef', 'The band’s field of dots'],
    ['Orange', '--orange', '#ff5b0f', 'The mark, the arrow chip, the dot, hovers'],
    ['Orange ink', '--orange-ink', '#e24a05', 'Small orange text on white: errors'],
    ['Footer', '.foot', '#151515', 'The footer, edge to edge']
];

// The night colours: only the audit's story cards and this page still use them.
export const NIGHT = [
    ['Night', 'night', '#1f0504', 'The story cards’ ground, this page'],
    ['Night 2', 'night-2', '#2b0806', 'A raised cell, a terminal'],
    ['Cream', 'cream', '#f6efe6', 'Text on the studio and on night'],
    ['Cream 2', 'cream-2', 'rgba(246,239,230,.68)', 'Body copy on night'],
    ['Cream 3', 'cream-3', 'rgba(246,239,230,.42)', 'Labels on night'],
    ['Line dark', 'line-dark', 'rgba(246,239,230,.12)', 'Hairlines on night'],
    ['Orange glow', 'orange-glow', '#ff8a3d', 'Light: shimmer, sparks, beams']
];

export const EMBER = [['ember-1', '#1f0504'], ['ember-2', '#8f0f08'], ['ember-3', '#cc330a'], ['ember-4', '#eb6312']];

// role, weight, size, class, sample px, sample weight
export const SCALE = [
    ['Page headline.', 'Geist 300', 'clamp(32px, 6.2vw, 104px), line height 0.98, -0.035em', '.hd-xl · h1', 64, 300],
    ['Section headline.', 'Geist 300', 'clamp(26px, 3.4vw, 56px), line height 1.04, -0.03em', '.hd-2 · h2', 40, 300],
    ['The band’s line.', 'Geist 300', 'clamp(44px, 5.6vw, 92px), line height 1, -0.04em; 40px on phones', '.band-h', 44, 300],
    ['A card’s name', 'Geist 400', '19px, line height 1.3 (21px on Work)', '.t-card · .name', 19, 400],
    ['Reading copy', 'Geist 400', '17–18px, line height 1.65, #333', '.j-prose · .cs-part p', 18, 400],
    ['Body', 'Geist 400', '15px, line height 1.55, #5c5c5c', '.t-body', 15, 400],
    ['Nav, back link, Menu', 'Geist 400', '16px, line height 1.3', '.tb-nav · .tb-back', 16, 400],
    ['Button', 'Geist 500', '16px in the pill; 15px in .btn', '.band-cta · .btn', 16, 500],
    ['Meta', 'Geist 400', '13px, line height 1.4, #8a8a8a', '.t-meta', 13, 400],
    ['Tag', 'Geist 500', '12px: the smallest text on the site', '.img-tag · .tag', 12, 500]
];

export const CURVES = [
    ['ease', [0.2, 0.7, 0.1, 1], 0.45, 'Hovers, things rising in, the page arriving'],
    ['rise', [0.19, 1, 0.22, 1], 0.6, 'The home’s hero words and its arrow chip'],
    ['swap', [0.65, 0, 0.35, 1], 0.15, 'One view leaving for the next']
];

export const MOTION = [
    ['Between documents', 'To or from the home’s studio, a slide: the new page up from the bottom over the old in 0.7s (cubic-bezier(.22,1,.36,1)), the old sinking back 5% and dimming; going home from Work or the contact page the studio rises over the sheet. Between white pages, a 0.5s ease-in-out fade. src/shared/page-slide.css and page-slide.head.js, inline in every head.'],
    ['The home’s sheet', 'A page comes up over the studio in 0.7s and the studio rises back over it in 0.7s; between two pages, a 0.25s swap.'],
    ['Rise', 'Things fade up 12px over 0.4s, 40ms apart, once, as they are scrolled to. src/shared/Rise.jsx; .rise in site.css.'],
    ['Pinned scenes', 'The wheel, the board, the weeks, what the Warehouse keeps: the scroll sets a target, the scene glides there on its own clock. Exponential ease, time constant 0.45s.'],
    ['Hovers', 'A card’s picture to 1.02 over 0.5s; the arrow to orange in 0.2s; the pill’s chip 3px in 0.35s; a nav underline drawn from the right in 0.35s.'],
    ['Reduced motion', 'Every pinned scene has a still. No chromatic split, no transitions. The page reads in full.'],
    ['Touch', 'The chromatic split and the footer’s snap are for a mouse or trackpad only.']
];

// The pieces the pages are made of today: name, where it lives, the rule.
export const PIECES = [
    ['Top bar', 'Shell.jsx TopBar · .tb-* (site.css .top)', 'Logo left, nav right, 18px down. `back={{ href, label }}` shows only “← back”. Phones: Menu and a full sheet.'],
    ['Intro', '.intro · .intro-h · .intro-p', 'Headline in columns 1–7, subtext in 9–12 level with its last line; alone, the headline takes the full width.'],
    ['Glass tag', '.img-tags · .img-tag (site.css .shot .pill)', 'On a picture, 12px in from its top left. No border.'],
    ['Card', 'PostCard · .case · [data-rgb]', 'Picture, name with an arrow, one line. Chromatic split, 1.02, orange arrow on hover.'],
    ['Pill button', '.band-cta + .band-chip (site.css .cta-pill)', 'Near black, orange arrow chip. The one action of a view.'],
    ['Plain buttons', '.btn · .btn-ghost', 'An ink pill, and a white one with a hairline, for actions inside a flow (the audit).'],
    ['Text link', '.cta (site.css .link)', '“↳” and words, a thin underline that turns orange.'],
    ['Tag and chip', '.tag · .j-chip', 'An ink label, 12px. A soft-fill pill that turns ink when picked.'],
    ['Hairline cells', '.hairgrid · .card-fill', 'Cells sharing 1px lines; a soft-fill card with a 10px radius.'],
    ['Band', 'Shell.jsx Band · dot-field.js', 'The page’s last line on a field of dots, and “Book a call”.'],
    ['Footer', 'Shell.jsx Footer · .foot-card', 'Dark, edge to edge, under the page. foot-snap.js settles the scroll on it.'],
    ['Wheel and board', 'src/loop/Wheel.jsx · Board.jsx', 'Pinned scenes that glide to where the scroll points. Words left, picture right; on phones picture above, words below.']
];

export const rulesMarkdown = () => '# KTLG design rules (16 Dec 2026)\n\n' + RULES.map(([k, v]) => `- **${k}.** ${v}`).join('\n') +
    '\n\n## Never\n\n' + NEVER.map((n) => `- ${n}`).join('\n') +
    '\n\n## Voice\n\n- The name is KTLG, in capitals.\n' + VOICE.map((v) => `- Say: ${v[1]} Never: ${v[3]}`).join('\n') + '\n';
