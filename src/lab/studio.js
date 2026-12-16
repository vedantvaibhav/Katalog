// D, "the studio" (hero lab, 16 Dec 2026): the procession that is now the home's hero
// (src/home/studio.js). Here it also has the tone buttons the owner chose the background with.
import { startStudio } from '../home/studio.js';

const box = document.querySelector('[data-studio]');
if (box) {
    window.__studio = startStudio({ box, base: import.meta.env.BASE_URL });
    document.querySelectorAll('.st-tones button').forEach((b) => b.addEventListener('click', () => {
        box.dataset.tone = b.dataset.tone;
        document.querySelectorAll('.st-tones button').forEach((o) => o.classList.toggle('is-on', o === b));
    }));
}
