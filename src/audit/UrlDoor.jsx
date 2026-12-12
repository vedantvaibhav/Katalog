// The audit's second door (was /deep-dive): send a store link instead of photos and we write back
// within 24 hours. Since 2 Dec 2026 it floats free beside the drop (the owner: "on the other side… a
// free-floating form"): one short line, two underline fields one under the other, the ink pill. It sends nothing yet (the owner's choice): a valid entry swaps the form for a
// thank-you line. Field handling after the earlier round's src/deepdive/Form.jsx.
import { useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/** "yourbrand.com" → { url: "https://yourbrand.com/", host: "yourbrand.com" }, or { error }. Bare domains are fine. */
export function normalizeUrl(raw) {
    let s = (raw || '').trim();
    if (!s) return { error: 'Add your site’s address, like yourbrand.com' };
    if (/\s/.test(s)) return { error: 'That address has a space in it' };
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s.replace(/^\/+/, '')}`;
    let u;
    try { u = new URL(s); } catch { return { error: 'That doesn’t look like a web address yet' }; }
    if (!/^https?:$/.test(u.protocol)) return { error: 'Use a web address, like yourbrand.com' };
    if (u.username || u.password) return { error: 'That looks like an email. Add your site’s address' };
    const h = u.hostname.toLowerCase();
    const label = '[a-z0-9](?:[a-z0-9-]*[a-z0-9])?';
    if (!new RegExp(`^(?:${label}\\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$`).test(h)) return { error: 'Add the full domain, like yourbrand.com' };
    return { url: u.href, host: h.replace(/^www\./, '') };
}

export function checkEmail(raw) {
    const s = (raw || '').trim();
    if (!s) return { email: '' };
    return /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(s) ? { email: s } : { error: 'Check the email, like you@yourbrand.com' };
}

const Arrow = () => <svg viewBox="0 0 16 14" aria-hidden="true"><path d="M1 7H15M10 2L15 7L10 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export function UrlDoor() {
    const id = useId();
    const [url, setUrl] = useState('');
    const [email, setEmail] = useState('');
    const [err, setErr] = useState({});
    const [sent, setSent] = useState(null);
    const urlRef = useRef(null), emailRef = useRef(null);

    const submit = (e) => {
        e.preventDefault();
        const u = normalizeUrl(url), m = checkEmail(email);
        setErr({ url: u.error, email: m.error });
        if (u.error) { urlRef.current?.focus(); return; }
        if (m.error) { emailRef.current?.focus(); return; }
        const entry = { url: u.url, host: u.host, email: m.email, at: new Date().toISOString() };
        // TODO: POST `entry` ({ url, host, email, at }) to the studio's inbox here once it exists.
        // Nothing is sent for now (the owner's choice): the form only thanks the sender.
        setSent(entry);
    };

    return (
        <section className="ud" aria-labelledby={`${id}-h`}>
            <h2 id={`${id}-h`} className="ud-h">Or send your store link. We’ll reply in 24 hours.</h2>

            <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                    <motion.p key="thanks" ref={(el) => el?.focus({ preventScroll: true })} tabIndex={-1} role="status" className="ud-thanks"
                        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.1, 1] }}>
                        Thanks. We’ll look at <b>{sent.host}</b> and {sent.email ? 'write back within 24 hours.' : 'get back to you.'}
                    </motion.p>
                ) : (
                    <motion.form key="form" className="ud-fields" onSubmit={submit} noValidate
                        initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }}
                        exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.1, 1], delay: 0.08 }}>
                        <div className="ud-field" data-bad={err.url ? '' : undefined}>
                            <label htmlFor={`${id}-url`}>Your site</label>
                            <input ref={urlRef} id={`${id}-url`} name="url" type="text" inputMode="url" required
                                autoComplete="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next"
                                placeholder="yourbrand.com" value={url}
                                onChange={(e) => { setUrl(e.target.value); if (err.url) setErr((x) => ({ ...x, url: undefined })); }}
                                aria-invalid={err.url ? 'true' : undefined} aria-describedby={`${id}-url-err`} />
                            <p id={`${id}-url-err`} className="ud-err" aria-live="polite">{err.url || ''}</p>
                        </div>
                        <div className="ud-field" data-bad={err.email ? '' : undefined}>
                            <label htmlFor={`${id}-email`}>Email <em>(optional)</em></label>
                            <input ref={emailRef} id={`${id}-email`} name="email" type="email" inputMode="email"
                                autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send"
                                placeholder="you@yourbrand.com" value={email}
                                onChange={(e) => { setEmail(e.target.value); if (err.email) setErr((x) => ({ ...x, email: undefined })); }}
                                aria-invalid={err.email ? 'true' : undefined} aria-describedby={`${id}-email-err`} />
                            <p id={`${id}-email-err`} className="ud-err" aria-live="polite">{err.email || ''}</p>
                        </div>
                        <button type="submit" className="ud-send">Send my audit <span className="ud-chip"><Arrow /></span></button>
                    </motion.form>
                )}
            </AnimatePresence>
        </section>
    );
}
