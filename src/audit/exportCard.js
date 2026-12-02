// "Save my audit": draws the summary card on a canvas (1080 x 1920, story-sized) and saves it as a PNG.
import { FEELINGS, FEELING_LINE } from './profile.js';
import { MARK_PATH } from '../shared/Mark.jsx';

const W = 1080, H = 1920;

function wrap(ctx, text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '';
    for (const w of words) {
        const t = line ? `${line} ${w}` : w;
        if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t;
    }
    if (line) ctx.fillText(line, x, y);
    return y + lh;
}

export async function drawSummary(r) {
    try { await Promise.all([document.fonts.load('400 120px "Bebas Neue"'), document.fonts.load('400 40px Geist'), document.fonts.load('italic 60px "Instrument Serif"')]); } catch { /* fall back */ }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0b0403'; ctx.fillRect(0, 0, W, H);
    // embers from below
    const g = ctx.createRadialGradient(W / 2, H * 1.08, 40, W / 2, H * 1.08, H * 0.75);
    g.addColorStop(0, 'rgba(235,99,18,.85)'); g.addColorStop(0.35, 'rgba(204,51,10,.5)'); g.addColorStop(0.6, 'rgba(143,15,8,.25)'); g.addColorStop(1, 'rgba(11,4,3,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // burst, top right
    ctx.save(); ctx.translate(W - 120, 230); ctx.fillStyle = '#ff5b0f'; ctx.beginPath();
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, rr = i % 2 ? 120 : 190; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();

    const X = 80;
    ctx.fillStyle = 'rgba(246,239,230,.7)'; ctx.font = '400 56px "Bebas Neue"'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('MY CATALOG FEELS LIKE', X, 200);
    let fs = 300; ctx.font = `400 ${fs}px "Bebas Neue"`;
    const fitW = W - 2 * X - 40, tw = ctx.measureText(r.today.toUpperCase() + '.').width;
    if (tw > fitW) { fs = Math.floor(fs * fitW / tw); ctx.font = `400 ${fs}px "Bebas Neue"`; }
    ctx.fillStyle = '#f6efe6';
    ctx.fillText(r.today.toUpperCase(), X - 6, 470);
    ctx.fillStyle = '#ff5b0f'; ctx.fillText('.', X - 6 + ctx.measureText(r.today.toUpperCase()).width, 470);
    ctx.fillStyle = '#f6efe6'; ctx.font = 'italic 60px "Instrument Serif"';
    wrap(ctx, FEELING_LINE[r.today], X, 560, W - 2 * X, 66);

    // emotion map
    const cx = W / 2, cy = 905, R = 200;
    const pt = (i, rr) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; };
    ctx.strokeStyle = 'rgba(246,239,230,.16)'; ctx.lineWidth = 2;
    [0.25, 0.5, 0.75, 1].forEach((k) => { ctx.beginPath(); ctx.arc(cx, cy, R * k, 0, Math.PI * 2); ctx.stroke(); });
    FEELINGS.forEach((_, i) => { const [x, y] = pt(i, R); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); });
    const wi = FEELINGS.indexOf(r.answers.feeling);
    const [wx, wy] = pt(wi, R);
    const wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, 70); wg.addColorStop(0, 'rgba(255,176,122,.95)'); wg.addColorStop(1, 'rgba(255,91,15,0)');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(wx, wy, 70, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); FEELINGS.forEach((f, i) => { const [x, y] = pt(i, R * r.scores[f]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath();
    ctx.fillStyle = 'rgba(255,120,50,.78)'; ctx.fill(); ctx.strokeStyle = '#ff5b0f'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.font = '400 44px "Bebas Neue"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    FEELINGS.forEach((f, i) => { const [x, y] = pt(i, R + 52); ctx.fillStyle = f === r.answers.feeling ? '#ff8a3d' : 'rgba(246,239,230,.8)'; ctx.fillText(f.toUpperCase(), x, y); });
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    // palette
    let y = 1240;
    ctx.fillStyle = 'rgba(246,239,230,.7)'; ctx.font = '400 44px "Bebas Neue"'; ctx.fillText(`MY PALETTE: ${r.mood.name.toUpperCase()}`, X, y);
    y += 24;
    const sw = (W - 2 * X) / r.palette.length;
    r.palette.forEach((p, i) => { ctx.fillStyle = p.hex; ctx.fillRect(X + i * sw, y, sw, 90); });
    ctx.strokeStyle = 'rgba(246,239,230,.2)'; ctx.lineWidth = 2; ctx.strokeRect(X, y, W - 2 * X, 90);

    // directions
    y = 1430;
    ctx.fillStyle = 'rgba(246,239,230,.7)'; ctx.font = '400 44px "Bebas Neue"'; ctx.fillText('THREE DIRECTIONS', X, y);
    y += 70;
    r.directions.forEach((d) => {
        ctx.fillStyle = '#ff5b0f'; ctx.font = '400 56px "Bebas Neue"'; ctx.fillText(d.key, X, y);
        ctx.fillStyle = '#f6efe6'; ctx.fillText(d.title.toUpperCase(), X + 60, y);
        y += 64;
    });

    // loop
    ctx.fillStyle = '#f6efe6'; ctx.font = '400 32px Geist';
    wrap(ctx, `The loop: ${r.loop.refresh} hero SKUs, a new drop ${r.loop.cadenceWord}, ${r.loop.tests} variations a month against the control.`, X, 1690, W - 2 * X, 42);

    // foot: mark and name
    ctx.save(); ctx.translate(X, H - 128); ctx.scale(70 / 563, 70 / 563); ctx.fillStyle = '#ff5b0f'; ctx.fill(new Path2D(MARK_PATH)); ctx.restore();
    ctx.font = '400 40px Geist'; ctx.fillStyle = '#f6efe6'; ctx.fillText('catalog', X + 96, H - 78);
    let w1 = ctx.measureText('catalog').width; ctx.fillStyle = '#ff5b0f'; ctx.fillText('@', X + 96 + w1, H - 78);
    w1 += ctx.measureText('@').width; ctx.fillStyle = 'rgba(246,239,230,.7)'; ctx.fillText('ktlg', X + 96 + w1, H - 78);
    ctx.textAlign = 'right'; ctx.font = '400 28px Geist'; ctx.fillStyle = 'rgba(246,239,230,.6)';
    ctx.fillText('Read on my device. Nothing uploaded.', W - X, H - 78);
    return cv;
}

export async function savePNG(r) {
    const cv = await drawSummary(r);
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    const file = new File([blob], 'my-catalog-audit.png', { type: 'image/png' });
    // On phones, the share sheet puts it straight into the camera roll or a story
    if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ files: [file], title: 'My catalog' }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancelled'; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'my-catalog-audit.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'saved';
}
