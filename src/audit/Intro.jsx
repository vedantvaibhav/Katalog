// Step 1: the drop. Files by tap, camera roll or drag; or the sample pictures.
import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Burst, HalfMoon } from './ui.jsx';

export const MIN = 6, MAX = 30;
export const SAMPLES = ['shein', 'celio', 'sneakers', 'derby', 'ethnic-wear', 'crafeed', 'van-heusen', 'catalog'].map((s) => ({ src: `/work/${s}.jpg`, name: s }));

export function Intro({ images, setImages, onStart }) {
    const input = useRef(null);
    const [over, setOver] = useState(false);
    const [note, setNote] = useState('');

    const add = (files) => {
        const list = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
        if (!list.length) { setNote('Those were not pictures. JPG, PNG, WebP or HEIC from your camera roll all work.'); return; }
        const room = MAX - images.length;
        const taken = list.slice(0, Math.max(0, room)).map((f) => ({ src: URL.createObjectURL(f), name: f.name, local: true }));
        setImages([...images, ...taken]);
        setTimeout(() => document.getElementById('picked')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }), 120);
        setNote(list.length > room ? `We kept the first ${MAX}. That is plenty for a true read.` : '');
    };
    const remove = (i) => { const im = images[i]; if (im.local) URL.revokeObjectURL(im.src); setImages(images.filter((_, j) => j !== i)); };
    const need = Math.max(0, MIN - images.length);

    return (
        <section className="wrap relative overflow-hidden pb-[var(--gap)] pt-6 md:pt-12">
            <Burst className="pointer-events-none absolute -right-16 -top-10 h-56 w-56 opacity-[.13] md:right-10 md:h-96 md:w-96" />
            <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.19, 1, 0.22, 1] }} className="h-page relative">
                Audit your<br />catalog<span className="dot">.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25, duration: 0.8 }} className="relative mt-4 max-w-xl text-[17px] text-cream-2 md:text-[19px]">
                Six taps and a handful of pictures. See what your catalog makes people <em className="font-serif text-[1.2em] italic text-cream">feel</em>, and three things to test next.
            </motion.p>

            <div className="relative mt-8 grid gap-3 md:mt-10 md:grid-cols-[1.4fr_1fr]">
                <div
                    className={`beam ${over ? 'is-over' : ''} relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden border border-line-dark bg-night-2/70 px-6 py-10 text-center md:min-h-[340px]`}
                    onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                    onDragLeave={() => setOver(false)}
                    onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
                >
                    <div className="embers opacity-60" />
                    <HalfMoon className="pointer-events-none absolute -bottom-px left-1/2 h-16 w-32 -translate-x-1/2 opacity-80" />
                    <p className="brand relative text-[44px] text-cream md:text-[64px]">Drop 6 to 30<br />product images</p>
                    <p className="relative mt-3 text-cream-2">or take them from your camera roll</p>
                    <button type="button" onClick={() => input.current?.click()} className="btn relative mt-6 min-h-[52px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream">
                        Choose pictures
                    </button>
                    <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
                </div>

                <div className="flex flex-col justify-between gap-3 border border-line-dark p-5">
                    <div>
                        <p className="brand text-[28px] text-cream">No pictures to hand?</p>
                        <p className="mt-1 text-cream-2">Run it on eight pictures from our own work.</p>
                        <button type="button" onClick={() => { setImages(SAMPLES); setNote(''); onStart(SAMPLES); }} className="btn-ghost mt-4 min-h-[52px] w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange">
                            Try it with sample images
                        </button>
                    </div>
                    <p className="flex items-start gap-2 text-[13px] leading-snug text-cream-3">
                        <svg viewBox="0 0 16 16" className="mt-[2px] h-4 w-4 shrink-0 text-orange" aria-hidden="true"><path fill="currentColor" d="M8 1 2 3.5v4C2 11 4.6 14 8 15c3.4-1 6-4 6-7.5v-4L8 1Zm-1 10L4.5 8.5l1-1L7 9l3.5-3.5 1 1L7 11Z" /></svg>
                        Everything runs here, in your browser. Your pictures are never uploaded and never leave your device.
                    </p>
                </div>
            </div>

            <AnimatePresence>
                {images.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} id="picked" className="mt-6">
                        <ul className="grid grid-cols-5 gap-1 sm:grid-cols-8 md:grid-cols-10" aria-label="Your pictures">
                            {images.map((im, i) => (
                                <motion.li key={im.src} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="group relative aspect-square overflow-hidden bg-night-2">
                                    <img src={im.src} alt="" className="h-full w-full object-cover" />
                                    <button type="button" onClick={() => remove(i)} aria-label={`Remove picture ${i + 1}`} className="absolute right-0 top-0 grid h-7 w-7 place-items-center bg-night/80 text-cream opacity-90 hover:bg-orange hover:text-night focus-visible:opacity-100">×</button>
                                </motion.li>
                            ))}
                        </ul>
                        <div className="mt-4 flex flex-wrap items-center gap-4">
                            <button type="button" disabled={need > 0} onClick={() => onStart(images)} className="btn min-h-[56px] flex-1 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream">
                                {need > 0 ? `Add ${need} more to begin` : `Read my ${images.length} pictures`}
                            </button>
                            <span className="text-cream-3" aria-live="polite">{images.length} of {MAX}</span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            {note && <p className="mt-3 text-cream-2" role="status">{note}</p>}
        </section>
    );
}
