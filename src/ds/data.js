// What the design system page says: the rules, the tokens, the sections. The Markdown the
// "Copy the rules" button hands out is made from RULES, so the two never drift apart.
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
    ['Two moods, one brand', 'Day is the home: the 3D studio in its gradient, white pages over it. Night is every other page: the studio after dark, #0b0403, with the gradient glowing in from below like embers.'],
    ['One accent', 'Orange #ff5b0f is the only colour that is not night, cream or the gradient. No purple, no neon, no second accent.'],
    ['The studio gradient', '#1f0504 → #8f0f08 → #cc330a → #eb6312. Dark at the top, orange at the foot, never yellow. At night it is the glow from below.'],
    ['Three faces', 'Bebas Neue in capitals for headings, the nav and buttons. Geist for everything you read. Instrument Serif italic as the mystical accent: a word or a phrase, never a paragraph. No monospace.'],
    ['The full stop', 'A page heading ends with an orange full stop.'],
    ['Hairline cells', 'Cells share 1px hairlines. Square corners, no drop shadows, no floating rounded cards.'],
    ['Slow, luminous motion', 'Things rise, fade and glow; nothing bounces. Every page reads in full with motion turned off.'],
    ['A name and one line', 'An item is a name and one line under it. No tag, title and summary stacked three deep.'],
    ['Pictures', 'Pictures mix orange with black. Real products exactly as they are.'],
    ['No filler', 'No decorative dates, taglines or labels in corners. Real copy only.'],
    ['Tokens only', 'Colours come from the tokens: src/site.css for day, tailwind.config.js and src/shared/tokens.css for night.']
];

export const VOICE = [
    ['Say', 'Autonomous loops of cataloging.', 'Never', 'Creative services.'],
    ['Say', 'Room to grow. Next moves. What to test next.', 'Never', 'What a brand gets wrong.'],
    ['Say', 'The idea, in our own words.', 'Never', 'A framework, agency or thinker by name.'],
    ['Say', '5,000+ SKUs a month, from the case study it belongs to.', 'Never', 'A number rounded up, or one we cannot point to.']
];

export const DAY = [
    ['Orange', '--orange', '#ff5b0f', 'The accent: the mark, numbers, the full stop'],
    ['Orange ink', '--orange-ink', '#e24a05', 'Orange text on white, under 20px'],
    ['Ink', '--ink', '#141414', 'Text, primary buttons'],
    ['Ink 2', '--ink-2', 'rgba(20,20,20,.68)', 'Body copy beside a heading, labels'],
    ['Ink 3', '--ink-3', 'rgba(20,20,20,.44)', 'Placeholders, nav links not chosen'],
    ['Line', '--line', '#e4e2dc', 'The hairline between cells'],
    ['Paper', '--paper', '#f6f5f2', 'Hover fills, a field in focus'],
    ['White', '--white', '#ffffff', 'Every day page'],
    ['Cream', '--cream', '#f6efe6', 'Text on the studio gradient']
];

export const NIGHT = [
    ['Night', 'night', '#0b0403', 'Every night page'],
    ['Night 2', 'night-2', '#140806', 'A raised cell, a terminal'],
    ['Night 3', 'night-3', '#1f0504', 'The gradient’s first stop, deepest glow'],
    ['Cream', 'cream', '#f6efe6', 'Text on night'],
    ['Cream 2', 'cream-2', 'rgba(246,239,230,.68)', 'Body copy, a line under a name'],
    ['Cream 3', 'cream-3', 'rgba(246,239,230,.42)', 'Labels, nav links not chosen'],
    ['Line dark', 'line-dark', 'rgba(246,239,230,.12)', 'The hairline between cells at night'],
    ['Orange', 'orange', '#ff5b0f', 'The one accent'],
    ['Orange ink', 'orange-ink', '#e24a05', 'Pressed, or orange on cream'],
    ['Orange glow', 'orange-glow', '#ff8a3d', 'Light: shimmer, sparks, beams']
];

export const EMBER = [['ember-1', '#1f0504'], ['ember-2', '#8f0f08'], ['ember-3', '#cc330a'], ['ember-4', '#eb6312']];

export const SCALE = [
    ['Page heading', 'Bebas Neue', 'clamp(60px, 11vw, 168px), line height 0.86', '.h-page', 'display', 64],
    ['Section heading', 'Bebas Neue', 'clamp(28px, 4vw, 56px)', '.h-section', 'display', 40],
    ['Name of an item', 'Bebas Neue', '28 to 46px', '.brand', 'display', 32],
    ['Nav, buttons', 'Bebas Neue', '20 to 24px', '.brand', 'display', 24],
    ['Accent', 'Instrument Serif italic', 'with the line it sits in', 'font-serif italic', 'serif', 30],
    ['Lede', 'Geist', '16 to 18px, line height 1.5', 'text-lg', 'sans', 18],
    ['Body', 'Geist', '15px', 'body', 'sans', 15],
    ['Label', 'Geist 500', '13px, cream 3', 'text-[13px]', 'sans', 13]
];

export const CURVES = [
    ['rise', [0.19, 1, 0.22, 1], 1.2, 'Things arriving: a page, a row, a heading, a word'],
    ['swap', [0.65, 0, 0.35, 1], 0.55, 'A thing crossing from one place to another'],
    ['ease', [0.2, 0.7, 0.1, 1], 0.45, 'Hovers and small changes']
];

export const rulesMarkdown = () => '# catalog@ktlg design rules\n\n' + RULES.map(([k, v]) => `- **${k}.** ${v}`).join('\n') +
    '\n\n## Voice\n\n- The name is catalog@ktlg, in lower case, the @ in orange.\n' + VOICE.map((v) => `- Say: ${v[1]} Never: ${v[3]}`).join('\n') + '\n';
