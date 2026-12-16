// Step 1 (the owner, 2 Dec 2026: "make it full… it doesn't feel like a drop… way too much text"):
// under the headline, two columns. On the left, about 60% of the width, the drop: one full box that
// takes a click anywhere and files dropped anywhere on the page (it lights while you drag), with an
// icon, one line, the button and "Stays on your device". Under the box, outside it (the owner: "should
// be outside the upload block"), two sample projects to start with, as pictures. On the right, floating free, the second door: send a store link and we
// reply in 24 hours (UrlDoor.jsx). The pictures you add line up under the drop.
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rise } from '../shared/Rise.jsx';
import { UrlDoor } from './UrlDoor.jsx';
import { cut as cutLooks } from '../loop/pics.js';

export const MIN = 6, MAX = 30;
export const SAMPLES = ['shein', 'celio', 'sneakers', 'derby', 'ethnic-wear', 'crafeed', 'van-heusen', 'catalog'].map((s) => ({ src: `/work/${s}.jpg`, name: s }));

// Line icons for the drop zone: 1.5 stroke in currentColor.
const ico = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const UploadIcon = (p) => <svg viewBox="0 0 24 24" {...ico} {...p}><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" /><path d="M3.5 14v4.5a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V14" /></svg>;
const LockIcon = (p) => <svg viewBox="0 0 24 24" {...ico} {...p}><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>;
const Arrow = () => <svg viewBox="0 0 16 14" width="14" height="12" aria-hidden="true"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** The two sample projects to start with: the campaign pictures from the case studies, and one
 *  product in nine looks (public/work/catalog.jpg, cut into its nine pictures by src/loop/pics.js). */
function useSampleSets() {
    const [looks, setLooks] = useState(null);
    useEffect(() => {
        let dead = false;
        cutLooks().then((urls) => { if (!dead && urls) setLooks(urls.map((src, i) => ({ src, name: `look-${i + 1}` }))); });
        return () => { dead = true; };
    }, []);
    return [
        { key: 'campaign', name: 'Campaign pictures', pics: SAMPLES, show: [SAMPLES[0], SAMPLES[1], SAMPLES[3]] },
        { key: 'looks', name: 'One product, nine looks', pics: looks, show: looks ? [looks[0], looks[4], looks[7]] : [null, null, null] }
    ];
}

export function Intro({ images, setImages, onStart }) {
    const input = useRef(null);
    const [over, setOver] = useState(false);
    const [note, setNote] = useState('');
    const sets = useSampleSets();

    const add = (files) => {
        const list = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
        if (!list.length) { setNote('Those were not photos. JPG, PNG, WebP or HEIC from your camera roll all work.'); return; }
        const room = MAX - images.length;
        const taken = list.slice(0, Math.max(0, room)).map((f) => ({ src: URL.createObjectURL(f), name: f.name, local: true }));
        setImages([...images, ...taken]);
        setTimeout(() => document.getElementById('picked')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }), 120);
        setNote(list.length > room ? `We kept the first ${MAX}. That is plenty for a true read.` : '');
    };
    const addRef = useRef(add); addRef.current = add;
    const remove = (i) => { const im = images[i]; if (im.local) URL.revokeObjectURL(im.src); setImages(images.filter((_, j) => j !== i)); };
    const need = Math.max(0, MIN - images.length);
    const pick = () => input.current?.click();
    const sample = (set) => { if (!set.pics) return; setImages(set.pics); setNote(''); onStart(set.pics); };

    // files can be dropped anywhere on the page, not only on the box; the box lights while they are dragged
    useEffect(() => {
        let depth = 0;
        const files = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
        const enter = (e) => { if (!files(e)) return; depth++; setOver(true); };
        const leave = (e) => { if (!files(e)) return; depth = Math.max(0, depth - 1); if (!depth) setOver(false); };
        const overFn = (e) => { if (files(e)) e.preventDefault(); };
        const drop = (e) => { if (!files(e)) return; e.preventDefault(); depth = 0; setOver(false); addRef.current(e.dataTransfer.files); };
        window.addEventListener('dragenter', enter); window.addEventListener('dragleave', leave);
        window.addEventListener('dragover', overFn); window.addEventListener('drop', drop);
        return () => {
            window.removeEventListener('dragenter', enter); window.removeEventListener('dragleave', leave);
            window.removeEventListener('dragover', overFn); window.removeEventListener('drop', drop);
        };
    }, []);

    return (
        <section className="wrap relative pt-[clamp(60px,6.6vw,112px)]">
            <div className="intro">
                <Rise as="h1" now className="intro-h hd-xl">Get a free product page audit.</Rise>
            </div>

            <div className="au-split">
                <div className="au-left">
                    <Rise now i={3} className={`au-drop${over ? ' is-over' : ''}`} onClick={(e) => { if (!e.target.closest('button')) pick(); }}>
                        <div className="au-drop-main">
                            <UploadIcon width="40" height="40" className="au-drop-ico" />
                            <p className="au-drop-line">{over ? 'Let go to add them.' : 'Drop in 6 to 30 product photos.'}</p>
                            <button type="button" onClick={pick} className="btn mt-7 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange">Choose pictures</button>
                            <p className="au-drop-safe"><LockIcon width="16" height="16" />Stays on your device</p>
                        </div>
                        <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
                    </Rise>

                    <Rise now i={4} className="au-samples">
                        <p className="t-meta">Or start with a sample</p>
                        <div className="au-sample-row">
                            {sets.map((set) => (
                                <button key={set.key} type="button" className="au-sample" onClick={() => sample(set)} disabled={!set.pics} aria-label={`Try it with the sample: ${set.name}, ${set.pics ? set.pics.length : ''} photos`}>
                                    <span className="au-sample-pics" aria-hidden="true">
                                        {set.show.map((im, j) => <span key={j}>{im && <img src={im.src} alt="" draggable="false" />}</span>)}
                                    </span>
                                    <span className="au-sample-name"><span>{set.name}</span><Arrow /></span>
                                    <span className="au-sample-n">{set.pics ? `${set.pics.length} photos` : 'Getting it ready'}</span>
                                </button>
                            ))}
                        </div>
                    </Rise>

                    <AnimatePresence>
                        {images.length > 0 && (
                            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.1, 1] }} id="picked" className="mt-6">
                                <ul className="grid grid-cols-5 gap-[6px] sm:grid-cols-8" aria-label="Your photos">
                                    {images.map((im, i) => (
                                        <motion.li key={im.src} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className="group relative aspect-square overflow-hidden rounded-[6px] bg-fill">
                                            <img src={im.src} alt="" className="h-full w-full object-cover" />
                                            <button type="button" onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`} className="au-x absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-[14px] leading-none text-ink hover:bg-ink hover:text-white focus-visible:opacity-100">×</button>
                                        </motion.li>
                                    ))}
                                </ul>
                                <div className="mt-4 flex flex-wrap items-center gap-4">
                                    <button type="button" disabled={need > 0} onClick={() => onStart(images)} className="btn flex-1 disabled:cursor-not-allowed sm:flex-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange">
                                        {need > 0 ? `Add ${need} more to begin` : `Read my ${images.length} photos`}
                                    </button>
                                    <span className="t-meta" aria-live="polite">{images.length} of {MAX}</span>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    {note && <p className="t-body mt-3" role="status">{note}</p>}
                </div>

                <Rise now i={5} className="au-right">
                    <UrlDoor />
                </Rise>
            </div>
        </section>
    );
}
