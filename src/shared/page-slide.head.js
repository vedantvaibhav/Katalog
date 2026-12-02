// The slide between pages, the part a page does itself (see page-slide.css). Inline in every
// page's <head> (vite.config.js), so it runs before the first frame. Plain ES5-ish, no imports.
// Leaving: a click on a link to another page of the site notes what the next page will slide in
// over ("studio", the home's gradient, or "paper", a white page). Arriving: if that note is fresh
// and the browser is not running its own transition between the two documents, <html> gets
// `slide-in` and the page slides up; the classes come off when it has landed.
(function () {
    var KEY = 'ktlg-from', doc = document, root = doc.documentElement;
    var home = function () { return /^\/(index\.html)?$/.test(location.pathname); };

    addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target && e.target.closest && e.target.closest('a[href]');
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        var u;
        try { u = new URL(a.href, location.href); } catch (x) { return; }
        if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
        var from = home() && !doc.body.classList.contains('page-open') ? 'studio' : 'paper';
        try { sessionStorage.setItem(KEY, from + '|' + Date.now()); } catch (x) { /* private mode */ }
    });

    var note = null;
    try { note = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (x) { /* private mode */ }
    if (!note) return;
    var parts = note.split('|'), from = parts[0] === 'studio' ? 'studio' : 'paper';
    if (Date.now() - Number(parts[1]) > 8000) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var slid = false;
    var slide = function () {
        if (slid) return;
        slid = true;
        var names = ['slide-in', 'from-' + from, home() ? 'to-studio' : 'to-paper'];
        root.classList.add.apply(root.classList, names);
        root.setAttribute('data-slid', from);            // left on <html>: says the page slid in, and over what
        var done = function () { root.classList.remove.apply(root.classList, names); };
        addEventListener('animationend', function landed(e) {
            if (e.animationName !== 'page-slide') return;
            removeEventListener('animationend', landed);
            root.setAttribute('data-slid', from + ' landed');
            done();
        });
        setTimeout(done, 1200);
    };
    if ('onpagereveal' in window) {
        addEventListener('pagereveal', function (e) {
            if (!e.viewTransition) return slide();
            // the browser's own transition; if it gives up, the page still slides
            if (e.viewTransition.ready && e.viewTransition.ready.catch) e.viewTransition.ready.catch(slide);
        }, { once: true });
    } else slide();
})();
