import re
d = re.search(r' d="([^"]+)"', open('public/brand/katalog-mark.svg').read()).group(1)
MARK = f'<svg viewBox="0 0 563.14 563.95" aria-hidden="true"><path fill="currentColor" d="{d}"/></svg>'
ARROW = '<svg width="22" height="18" viewBox="0 0 16 14" aria-hidden="true"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
BIG_ARROW = '<svg width="34" height="30" viewBox="0 0 16 14" aria-hidden="true"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

def swatch(name, token, value, use, fill=None, ink=False):
    fill = fill or value
    return f'<div class="sw"><div class="chip{" on-dark" if ink else ""}" style="background:{fill}"></div><b>{name}</b><code>--{token}</code><span>{value}</span><em>{use}</em></div>'

def table(rows, head=('Token', 'Use')):
    return '<table><thead><tr>' + ''.join(f'<th>{h}</th>' for h in head) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table>'

RULES = [
    'Colours come from the tokens in <code>src/site.css</code>. No other hex values.',
    'One accent: orange. On white, small orange text uses <code>--orange-ink</code>.',
    'Bebas Neue for headings and the nav, Geist for everything else, Bricolage Grotesque only in the wordmark (kept for later). No monospace.',
    'Cells sit on hairlines (<code>.grid</code>). No rounded corners, no dotted bands, no drop shadows on cards.',
    'Motion is quiet: things fade. Two moves travel, both waves: the page coming up over the home, and lifting away again, with a little spring, going home.',
    'An item is a name and one line. No tag, title and summary stacked three deep.',
    'Pictures mix orange with black. Never a frame that is all orange.',
    'Pages are white. Only the home page sits in the studio gradient.',
]

SECTIONS = []
def section(key, group, title, lede, body):
    SECTIONS.append((key, group, title, lede, body))

section('overview', 'Get started', 'Overview',
    'The colours, type, motion and pieces every Katalog page is built from. The site reads the same styles as this page, so what you see here is what ships.',
    f'''<h3>Rules everywhere</h3>
    <ul class="rules">{''.join(f'<li>{r}</li>' for r in RULES)}</ul>
    <h3>Files</h3>
    {table([
        ['<code>src/site.css</code>', 'The tokens and every component, for the site and this page'],
        ['<code>index.html</code>', 'The home page and the pages, with their copy'],
        ['<code>src/pages.js</code>', 'How pages come and go, the case study pages, the form'],
        ['<code>src/cases.js</code>', 'The seven case studies'],
        ['<code>src/stage.js</code>', 'The studio gradient the figure stands in'],
        ['<code>public/brand/katalog-mark.svg</code>', 'The mark'],
    ], ('File', 'Holds'))}
    <div class="row-actions"><button class="ds-btn" data-copy>Copy the rules as Markdown</button></div>
    <h3>Credits</h3>
    <p class="note">The three outfits on the home page are captures by <a href="https://superspl.at/user/schindelar3d" target="_blank" rel="noopener">Christoph Schindelar</a>, used under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> with their colours changed. The stage is built on the splat-fashion demo by Will Eastcott (MIT), with <a href="https://playcanvas.com" target="_blank" rel="noopener">PlayCanvas</a>.</p>''')

section('colour', 'Foundations', 'Colour',
    'Orange, ink and white, and the studio gradient the home page stands in. Everything else is a shade of these.',
    f'''<h3>Brand</h3>
    <div class="swatches">
        {swatch('Orange', 'orange', '#ff5b0f', 'The accent: the mark, numbers, the full stop after a heading')}
        {swatch('Orange ink', 'orange-ink', '#e24a05', 'Orange text on white, under 20px')}
        {swatch('Ink', 'ink', '#141414', 'Text, primary buttons')}
    </div>
    <h3>Text</h3>
    <div class="swatches">
        {swatch('Ink 2', 'ink-2', 'ink at 68%', 'Body copy beside a heading, labels', 'rgba(20,20,20,.68)')}
        {swatch('Ink 3', 'ink-3', 'ink at 44%', 'Placeholders, nav links not chosen', 'rgba(20,20,20,.44)')}
        {swatch('Cream', 'cream', '#f6efe6', 'Text on the studio gradient')}
    </div>
    <h3>Surfaces</h3>
    <div class="swatches">
        {swatch('White', 'white', '#ffffff', 'Every page')}
        {swatch('Paper', 'paper', '#f6f5f2', 'Hover fills, tags, a field in focus')}
        {swatch('Line', 'line', '#e4e2dc', 'The hairline between cells')}
    </div>
    <h3>The studio</h3>
    <div class="studio-swatch"><span>#1f0504</span><span>#8f0f08</span><span>#cc330a</span><span>#eb6312</span></div>
    <p class="note"><code>--studio</code>: dark at the top, orange at the foot, never yellow. The same four stops are in <code>src/stage.js</code>, where the 3D studio draws them.</p>''')

section('type', 'Foundations', 'Typography',
    'A tall, narrow display face for what you read first, and a quiet sans for everything you read after.',
    f'''<div class="specimen"><span class="label">Display · Bebas Neue 400</span><div class="spec-h1">Work<i>.</i></div><p class="note">Headings, nav, names, buttons. Always capitals. A page heading ends with an orange full stop.</p></div>
    <div class="specimen"><span class="label">Text · Geist 400 and 500</span><p class="spec-lede">On-model and lifestyle photos for every SKU, fashion or not, made as fast as you list them.</p><p class="note">Copy, labels, form fields. 15px base, 16 to 18px for a lede.</p></div>
    <div class="specimen"><span class="label">Wordmark · Bricolage Grotesque 800</span><div class="logo spec-word">{MARK}<span class="word">Katalog</span></div><p class="note">Only in the logo. Nowhere else.</p></div>
    <h3>Scale</h3>
    {table([
        ['Page heading', 'Bebas Neue', '60 to 132px, line height 0.86'],
        ['Section heading', 'Bebas Neue', '28 to 42px'],
        ['Name of an item', 'Bebas Neue', '28 to 46px'],
        ['Nav, buttons', 'Bebas Neue', '20 to 38px'],
        ['Lede', 'Geist', '16 to 18px, line height 1.5'],
        ['Body', 'Geist', '15px'],
        ['Label', 'Geist 500', '13px, ink 2'],
    ], ('Role', 'Face', 'Size'))}''')

section('layout', 'Foundations', 'Spacing and layout',
    'Tight: blocks sit close, and cells share hairlines instead of floating apart.',
    f'''{table([
        ['<code>--edge</code>', '16 to 36px', 'From the window edge to the content'],
        ['<code>--pad</code>', '16 to 24px', 'Inside a cell'],
        ['<code>--gap</code>', '36 to 64px', 'Between one block of a page and the next'],
        ['Max width', '1560px', 'A page’s content'],
    ], ('Token', 'Size', 'Use'))}
    <h3>The grid</h3>
    <div class="grid demo-grid"><div>Cell</div><div>Cell</div><div>Cell</div><div>Cell</div></div>
    <p class="note"><code>.grid</code>: a 1px hairline between cells and round them all, made by a 1px gap over the line colour. No rounded corners.</p>''')

section('motion', 'Foundations', 'Motion',
    'Mostly fades. Two moves travel: the page coming up over the home on a gentle wave, and lifting away from the bottom up on a springier one.',
    f'''{table([
        ['<code>--rise</code>', 'cubic-bezier(.19, 1, .22, 1)', '1.1 to 1.3s', 'Things arriving: a page, a row, a heading'],
        ['<code>--swap</code>', 'cubic-bezier(.65, 0, .35, 1)', '0.55s', 'A thing crossing from one place to another: the orange sliding under the outfit pills'],
        ['<code>--ease</code>', 'cubic-bezier(.2, .7, .1, 1)', '0.4 to 0.5s', 'Hovers'],
    ], ('Token', 'Curve', 'Time', 'Use'))}
    <div class="motion-demo"><div class="lane"><i></i><i></i><i></i></div><button class="ds-btn" data-play>Play</button></div>
    <p class="note">The loader fades away. A page comes up over the home on a gentle wave, its left side a little ahead of its right (<code>wave-in</code>). Between pages the old one fades out and the new one fades in, and going home the page lifts away from the bottom up, so the home comes up from below, its edge swinging past level and back before it settles (<code>wave-out</code>, written by <code>gen/wave-out.py</code>). Things lower on a page rise in as they are scrolled to.</p>''')

section('brand-logo', 'Brand', 'Logo',
    'The mark in orange, on its own for now. The name beside it, in Bricolage Grotesque, is ready for later.',
    f'''<div class="logo-tiles">
        <div class="tile studio"><div class="logo" style="color:var(--cream)">{MARK}<span class="word">Katalog</span></div><span>On the studio</span></div>
        <div class="tile"><div class="logo">{MARK}<span class="word">Katalog</span></div><span>On white</span></div>
        <div class="tile black"><div class="logo" style="color:var(--white)">{MARK}<span class="word">Katalog</span></div><span>On black</span></div>
        <div class="tile"><div class="logo mark-only">{MARK}</div><span>The mark alone</span></div>
    </div>
    <ul class="rules">
        <li>For now the site uses the mark alone, in the corner of the home page and in the top bar.</li>
        <li>The mark is always orange. When the name is used, it is cream on the studio and ink on white.</li>
        <li>The mark is 0.95 of the name's size, with 0.3 of it between them.</li>
        <li>Where the name will not fit, as in a phone's top bar, use the mark alone. Never smaller than 24px.</li>
        <li>Do not set the name in another face, outline it, stretch it or put it on a picture.</li>
    </ul>''')

section('imagery', 'Brand', 'Imagery',
    'Real products on real people, lit warm. Orange is the light, black is the room.',
    f'''<div class="pics">{''.join(f'<img src="work/{n}.jpg" alt="">' for n in ['shein','celio','derby','ethnic-wear','sneakers','crafeed'])}</div>
    <ul class="rules">
        <li>Mix orange with black: an orange glow, rim light or prop in a dark room. A frame that is all orange was turned down.</li>
        <li>The product is the subject: the garment exact, the people natural.</li>
        <li>No text or logos made in a picture, unless the brand's own mark was in the source.</li>
        <li>3:2, at least 1600px wide.</li>
    </ul>''')

section('voice', 'Brand', 'Voice',
    'Say it once, plainly, with the number.',
    '''<ul class="rules">
        <li>An item is a name and one line under it.</li>
        <li>Lead with the number when there is one: "5,000+ SKUs a month".</li>
        <li>"We" is the studio. Write about the brand's result, not our process.</li>
        <li>Numbers come from the case study they belong to. Never round them up.</li>
        <li>No filler: no dates, taglines or labels in corners.</li>
    </ul>''')

section('buttons', 'Components', 'Buttons',
    'Square, full-width bars in the display face. One primary action per view.',
    f'''<div class="ex">
        <form class="grid" onsubmit="return false"><button class="send" type="button">Book a demo {ARROW}</button></form>
        <a class="cta" href="#buttons"><span class="brand">Want this for your brand?</span>{BIG_ARROW}</a>
        <div class="ex-row"><a class="more" href="#buttons">Read the case study <span>&rarr;</span></a><a class="back" href="#buttons" style="margin:0"><span>&larr;</span> All work</a></div>
    </div>
    {table([
        ['Primary bar', '<code>.send</code>', 'The form’s one action. Ink, orange on hover.'],
        ['Call to action', '<code>.cta</code>', 'The foot of a page, leading somewhere new.'],
        ['Row action', '<code>.case .go</code>', 'Across the foot of a row: "Read the case study".'],
        ['Text link', '<code>.more</code>', 'Inline, orange ink, the arrow moves on hover.'],
        ['Back', '<code>.back</code>', 'Above a heading, to the page it came from.'],
    ], ('Kind', 'Class', 'Use'))}''')

section('navigation', 'Components', 'Navigation',
    'The home page has its pages large on the right; every other page has a bar across the top.',
    f'''<div class="ex nav-ex">
        <header class="top"><a class="logo" href="#navigation">{MARK}</a><nav><a class="brand" href="#navigation">Home</a><a class="brand current" href="#navigation">Work</a><a class="brand" href="#navigation">Services</a><a class="brand" href="#navigation">Get in touch</a></nav></header>
    </div>
    <div class="ex studio-nav"><div class="home-nav"><a class="brand" href="#navigation"><span class="num">01</span>Work</a><a class="brand" href="#navigation"><span class="num">02</span>Services</a><a class="brand" href="#navigation"><span class="num">03</span>Get in touch</a></div></div>
    <p class="note">The page you are on is in ink; the others are in ink 3. No dot or underline.</p>''')

section('case-row', 'Components', 'Case study row',
    'A card: a picture on the left, and on the right a name, its number, two sentences, what the work was, and the action across the foot. Cards stand apart, with a small gap.',
    f'''<div class="rows"><a class="case seen" href="#case-row">
        <span class="shot"><img src="work/derby.jpg" alt=""></span>
        <span class="info"><span class="body"><span class="name brand">Derby Jeans</span><span class="metric">114% better ROAS</span><span class="intro">Derby Jeans Community was growing faster than its shoots could keep up with. We replaced the shoot calendar with AI production.</span><span class="tags"><span>Catalog</span><span>Film</span></span></span><span class="go">Read the case study {ARROW}</span></span>
    </a></div>
    <ul class="rules"><li>The picture is always on the left, here and on a case study's own page.</li><li>The number goes under the name, never beside it.</li></ul>''')

section('stats', 'Components', 'Numbers',
    'A label, then the number large in orange. In fours, on the grid.',
    '''<div class="grid stats"><div class="stat"><span>SKUs a month</span><b>5,000+</b></div><div class="stat"><span>Images for every SKU</span><b>5</b></div><div class="stat"><span>Faster to go live</span><b>50%</b></div><div class="stat"><span>Studio shoot days</span><b>0</b></div></div>
    <p class="note">Say where the numbers come from, under them.</p>''')

section('form', 'Components', 'Form',
    'Fields are cells on the grid, one under another: a label, then the field. The primary bar runs across the foot.',
    f'''<form class="grid fields" style="max-width:560px;margin-top:20px" onsubmit="return false">
        <label class="field"><span>Full name</span><input placeholder="Jane Doe"></label>
        <label class="field"><span>Business email</span><input placeholder="you@yourbrand.com"></label>
        <div class="field"><span>Phone number <em>(optional)</em></span><div class="phone"><div class="picker"><span class="pick"><span>+91</span><svg viewBox="0 0 11 7" aria-hidden="true"><path d="M1 1L5.5 5.5L10 1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div><input placeholder="Phone number"></div></div>
        <button class="send" type="button">Book a demo {ARROW}</button>
    </form>
    <p class="note">A field in focus fills with paper and gets an orange line under it. The country code opens our own list, not the browser's. On Get in touch the form sits on the right, with the heading on the left and the brands sliding past under it in a row of hairline cells (<code>.marquee</code>), which ends level with the form: it is as tall as the form's button (<code>--bar</code>).</p>''')

section('logos', 'Components', 'Logo grid and tags',
    'Brands in their own colours, small in their cells. Tags are plain paper chips.',
    f'''<div class="grid logos">{''.join(f'<span><img src="brands/{n}.png" alt="{n}"></span>' for n in ['shein','celio','van-heusen','derby-jeans','calvin-klein','myntra','max'])}</div>
    <div class="tags" style="margin-top:20px"><span>Catalog</span><span>Social</span><span>3D film</span><span>AI search</span></div>''')

groups = []
for key, group, title, lede, body in SECTIONS:
    if not groups or groups[-1][0] != group: groups.append((group, []))
    groups[-1][1].append((key, title))
side = ''.join(f'<p>{g}</p>' + ''.join(f'<a href="#{k}" data-key="{k}">{t}</a>' for k, t in items) for g, items in groups)
main = ''
for i, (key, group, title, lede, body) in enumerate(SECTIONS):
    nxt = SECTIONS[(i + 1) % len(SECTIONS)]
    main += f'''
        <section class="ds" id="{key}" hidden>
            <span class="eyebrow">{group}</span>
            <h2 class="ds-h">{title}<i>.</i></h2>
            <p class="lede">{lede}</p>
            {body}
            <a class="next-sec" href="#{nxt[0]}"><span>Next</span><b class="brand">{nxt[2]}</b></a>
        </section>'''
rules_md = '# Katalog design rules\\n\\n' + '\\n'.join('- ' + re.sub(r'<[^>]+>', '`', r).replace('``', '`') for r in RULES)

html = f'''<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Design system · Katalog</title>
    <link rel="icon" href="/brand/katalog-mark.svg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Geist:wght@300..700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/src/site.css">
    <style>
        /* This page only: the site's styles (src/site.css) do the rest, so the examples are the real thing.
           In the build, Vite puts site.css after this block, so a rule here that should win over one
           of site.css's needs to be the more specific of the two (:root html, not html) */
        :root, :root body {{ height: auto; overflow: auto; background: var(--white); }}
        .ds-top {{ position: sticky; top: 0; z-index: 5; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px var(--edge); background: rgba(255,255,255,.92); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); }}
        .ds-top .logo {{ font-size: 26px; }}
        .ds-top .logo small {{ font: 500 14px/1 var(--text); letter-spacing: 0; color: var(--ink-2); margin-left: 6px; }}
        .ds-top a.site {{ color: var(--ink-2); text-decoration: none; }}
        .ds-top a.site:hover {{ color: var(--ink); }}
        .ds-wrap {{ display: grid; grid-template-columns: 220px minmax(0, 1fr); max-width: 1320px; margin: 0 auto; }}
        .ds-side {{ position: sticky; top: 55px; align-self: start; height: calc(100vh - 55px); overflow: auto; padding: 24px var(--edge) 40px; border-right: 1px solid var(--line); }}
        .ds-side p {{ margin: 18px 0 6px; font-size: 12px; color: var(--ink-3); }}
        .ds-side p:first-child {{ margin-top: 0; }}
        .ds-side a {{ display: block; padding: 6px 10px; margin: 0 -10px; text-decoration: none; color: var(--ink-2); }}
        .ds-side a:hover {{ color: var(--ink); background: var(--paper); }}
        .ds-side a.on {{ color: var(--ink); background: var(--paper); font-weight: 500; box-shadow: inset 2px 0 0 var(--orange); }}
        .ds-main {{ padding: 28px clamp(20px, 4vw, 56px) 80px; min-width: 0; }}
        @keyframes rise-in {{ from {{ translate: 0 40px; opacity: 0; }} }}
        .ds {{ max-width: 920px; animation: rise-in 0.9s var(--rise) both; }}
        .eyebrow {{ font-size: 13px; color: var(--ink-3); }}
        .ds-h {{ margin: 4px 0 0; font-size: clamp(48px, 6vw, 84px); line-height: 0.9; }}
        .ds-h i {{ font-style: normal; color: var(--orange); }}
        .ds h3 {{ margin: 36px 0 12px; font: 400 26px/1 var(--display); letter-spacing: 0.01em; text-transform: uppercase; }}
        .ds .note {{ color: var(--ink-2); margin: 12px 0 0; max-width: 70ch; }}
        .ds code {{ font: 500 13px/1 ui-monospace, Menlo, monospace; background: var(--paper); padding: 3px 6px; }}
        .rules {{ list-style: none; margin: 0; padding: 0; display: grid; gap: 1px; background: var(--line); border: 1px solid var(--line); }}
        .rules li {{ background: var(--white); padding: 13px var(--pad); }}
        .ds > .rules {{ margin-top: 24px; }}
        table {{ width: 100%; border-collapse: collapse; border: 1px solid var(--line); margin-top: 8px; }}
        th, td {{ text-align: left; padding: 11px var(--pad); border-bottom: 1px solid var(--line); vertical-align: top; }}
        th {{ font-size: 12px; font-weight: 500; color: var(--ink-3); background: var(--paper); }}
        .row-actions {{ margin-top: 24px; }}
        .ds-btn {{ all: unset; cursor: pointer; display: inline-flex; padding: 12px 18px 10px; background: var(--ink); color: var(--white); font: 400 20px/1 var(--display); letter-spacing: 0.02em; text-transform: uppercase; transition: background .25s, color .25s; }}
        .ds-btn:hover {{ background: var(--orange); color: var(--ink); }}
        .swatches {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: var(--line); border: 1px solid var(--line); }}
        .sw {{ background: var(--white); padding: 12px; display: grid; gap: 2px; }}
        .sw .chip {{ height: 84px; margin-bottom: 8px; border: 1px solid var(--line); }}
        .sw b {{ font-weight: 500; }}
        .sw code {{ justify-self: start; }}
        .sw span {{ color: var(--ink-2); font-size: 13px; }}
        .sw em {{ font-style: normal; color: var(--ink-3); font-size: 13px; }}
        .studio-swatch {{ display: grid; grid-template-columns: repeat(4, 1fr); height: 120px; background: var(--studio); background-attachment: scroll; align-items: end; }}
        .studio-swatch span {{ padding: 10px; color: var(--cream); font-size: 13px; }}
        .specimen {{ border: 1px solid var(--line); padding: var(--pad); margin-top: 20px; }}
        .specimen .label {{ font-size: 13px; color: var(--ink-3); }}
        .spec-h1 {{ font: 400 clamp(72px, 10vw, 140px)/0.86 var(--display); text-transform: uppercase; margin-top: 8px; }}
        .spec-h1 i {{ font-style: normal; color: var(--orange); }}
        .spec-lede {{ font-size: 22px; line-height: 1.45; max-width: 36ch; margin: 8px 0 0; }}
        .spec-word {{ font-size: 64px; margin-top: 10px; }}
        .demo-grid {{ grid-template-columns: repeat(4, 1fr); }}
        .demo-grid > div {{ padding: var(--pad); height: 80px; color: var(--ink-3); }}
        .motion-demo {{ display: flex; align-items: end; gap: 20px; margin-top: 20px; border: 1px solid var(--line); padding: var(--pad); }}
        .lane {{ flex: 1; display: flex; gap: 10px; height: 110px; align-items: end; overflow: hidden; }}
        .lane i {{ flex: 1; height: 90px; background: var(--ink); }}
        .lane i:nth-child(2) {{ background: var(--orange); }}
        .lane.go i {{ animation: rise-in 1.2s var(--rise) both; }}
        .lane.go i:nth-child(2) {{ animation-delay: .07s; }}
        .lane.go i:nth-child(3) {{ animation-delay: .14s; }}
        .logo-tiles {{ display: grid; grid-template-columns: repeat(2, 1fr); gap: 1px; background: var(--line); border: 1px solid var(--line); }}
        .logo-tiles .tile {{ position: relative; display: grid; place-items: center; height: 170px; background: var(--white); }}
        .logo-tiles .tile.studio {{ background: var(--studio); background-attachment: scroll; }}
        .logo-tiles .tile.black {{ background: var(--ink); }}
        .logo-tiles .tile > span {{ position: absolute; left: 12px; bottom: 10px; font-size: 12px; color: var(--ink-3); }}
        .logo-tiles .tile.studio > span, .logo-tiles .tile.black > span {{ color: rgba(255,255,255,.6); }}
        .logo-tiles .logo {{ font-size: 40px; }}
        .logo.mark-only svg {{ width: 56px; height: 56px; }}
        .pics {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: var(--line); border: 1px solid var(--line); }}
        .pics img {{ display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }}
        .ex {{ display: grid; gap: 16px; margin-top: 20px; }}
        .ex-row {{ display: flex; gap: 28px; align-items: center; }}
        .ex .cta {{ padding-top: 22px; padding-bottom: 22px; }}
        .nav-ex .top {{ border: 1px solid var(--line); }}
        .studio-nav {{ background: var(--studio); background-attachment: scroll; padding: 28px var(--pad); justify-items: end; }}
        .home-nav {{ display: grid; justify-items: end; gap: 2px; }}
        .home-nav a {{ display: flex; align-items: baseline; gap: 12px; text-decoration: none; font-size: 54px; line-height: 0.98; color: var(--cream); }}
        .home-nav .num {{ font: 500 11px/1 var(--text); color: rgba(246,239,230,.6); transform: translateY(-2em); }}
        .ds .rows {{ margin-top: 20px; }}
        .ds .stats, .ds .logos, .ds .fields {{ margin-top: 20px; }}
        .ds .logos {{ grid-template-columns: repeat(7, 1fr); }}
        .next-sec {{ display: flex; justify-content: space-between; align-items: center; margin-top: 56px; padding: 16px var(--pad) 13px; border: 1px solid var(--line); text-decoration: none; transition: background .3s; }}
        .next-sec span {{ color: var(--ink-2); }}
        .next-sec b {{ font-size: 28px; font-weight: 400; }}
        .next-sec:hover {{ background: var(--paper); }}
        @media (max-width: 860px) {{
            .ds-wrap {{ grid-template-columns: minmax(0, 1fr); }}
            .ds-side {{ position: static; height: auto; border-right: 0; border-bottom: 1px solid var(--line); display: flex; flex-wrap: wrap; gap: 4px 14px; padding-bottom: 16px; }}
            .ds-side p {{ width: 100%; margin: 10px 0 0; }}
            .ds-side a {{ margin: 0; }}
            .swatches, .pics, .logo-tiles {{ grid-template-columns: 1fr 1fr; }}
            .demo-grid {{ grid-template-columns: 1fr 1fr; }}
            .home-nav a {{ font-size: 40px; }}
            .ds .logos {{ grid-template-columns: repeat(3, 1fr); }}
        }}
    </style>
</head>
<body>
    <header class="ds-top">
        <a class="logo" href="#overview">{MARK}<small>Design system</small></a>
        <a class="site" href="/">Back to the site &rarr;</a>
    </header>
    <div class="ds-wrap">
        <nav class="ds-side" aria-label="Design system">{side}</nav>
        <main class="ds-main">{main}
        </main>
    </div>
    <script>
        // one section at a time, from the address (#colour); the side nav follows
        const sections = [...document.querySelectorAll('section.ds')];
        const show = () => {{
            const key = location.hash.slice(1);
            const on = sections.find(s => s.id === key) ?? sections[0];
            for (const s of sections) s.hidden = s !== on;
            for (const a of document.querySelectorAll('.ds-side a')) a.classList.toggle('on', a.dataset.key === on.id);
            document.title = on.querySelector('.ds-h').firstChild.textContent + ' · Katalog design system';
            window.scrollTo(0, 0);
        }};
        addEventListener('hashchange', show);
        show();
        document.querySelector('[data-play]')?.addEventListener('click', () => {{
            const lane = document.querySelector('.lane');
            lane.classList.remove('go'); void lane.offsetWidth; lane.classList.add('go');
        }});
        document.querySelector('[data-copy]')?.addEventListener('click', async (e) => {{
            await navigator.clipboard.writeText("{rules_md}");
            e.target.textContent = 'Copied';
            setTimeout(() => (e.target.textContent = 'Copy the rules as Markdown'), 1600);
        }});
    </script>
</body>
</html>
'''
open('design-system.html', 'w').write(html)
print(len(html), len(SECTIONS))
