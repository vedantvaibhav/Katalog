// The move between pages, the part a page does itself (see page-slide.css). Inline in every page's
// <head> (vite.config.js), so it runs before the first frame. Plain ES5-ish, no imports.
// The rule (the owner, 2 Dec 2026): to or from the home's studio it is the slide; from one white
// page to another (Work, How it works, The loop, Free audit, Journal, Say hi) a simple fade.
// Leaving: a click on a link to another page of the site notes where it came from and where it goes
// ("studio", the home with no page over it, or "paper", any white page). Arriving: if that note is
// fresh, the move is picked from it. Where the browser runs its own transition between the two
// documents it is told which (a view transition type, `slide` or `fade`); elsewhere <html> gets
// `slide-in` or `fade-in` and the page does it itself, and the classes come off when it has landed.
(function () {
    var KEY = 'ktlg-from', doc = document, root = doc.documentElement;
    var isHome = function (u) { return /^\/(index\.html)?$/.test(u.pathname) && (!u.hash || u.hash === '#' || u.hash === '#/'); };

    addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target && e.target.closest && e.target.closest('a[href]');
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        var u;
        try { u = new URL(a.href, location.href); } catch (x) { return; }
        if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
        // the home counts as the studio only near its top (the first screen); scrolled into its white-ish panels it is a page
        var from = isHome(location) && !doc.body.classList.contains('page-open') && scrollY < innerHeight * 0.6 ? 'studio' : 'paper';
        var to = isHome(u) ? 'studio' : 'paper';
        try { sessionStorage.setItem(KEY, from + '|' + to + '|' + Date.now()); } catch (x) { /* private mode */ }
    });

    var note = null;
    try { note = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (x) { /* private mode */ }
    if (!note) return;
    var parts = note.split('|'), from = parts[0] === 'studio' ? 'studio' : 'paper', to = parts[1] === 'studio' ? 'studio' : 'paper';
    if (Date.now() - Number(parts[2]) > 8000) return;
    // every move is a plain cut now (the owner, 17 Dec 2026: "quicker, simple cut"): nothing to do.
    // The fade and the slide are kept below and in page-slide.css, unused
    return;
    var kind = 'fade';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var ran = false;
    var run = function () {
        if (ran) return;
        ran = true;
        var names = kind === 'fade' ? ['fade-in'] : ['slide-in', 'from-' + from, to === 'studio' ? 'to-studio' : 'to-paper'];
        var anim = kind === 'fade' ? 'page-fade' : 'page-slide';
        root.classList.add.apply(root.classList, names);
        root.setAttribute('data-moved', kind + ' ' + from + '>' + to);     // left on <html>: what the page did, for testing
        var done = function () { root.classList.remove.apply(root.classList, names); };
        addEventListener('animationend', function landed(e) {
            if (e.animationName !== anim) return;
            removeEventListener('animationend', landed);
            root.setAttribute('data-moved', kind + ' ' + from + '>' + to + ' landed');
            done();
        });
        setTimeout(done, 1200);
    };
    if ('onpagereveal' in window) {
        addEventListener('pagereveal', function (e) {
            var vt = e.viewTransition;
            if (!vt) return run();
            // the browser's own transition: tell it which move (page-slide.css styles both)
            try { vt.types.add(kind); } catch (x) { /* no types: it slides */ }
            root.setAttribute('data-moved', kind + ' ' + from + '>' + to + ' (browser)');
            if (vt.ready && vt.ready.catch) vt.ready.catch(run);   // if it gives up, the page still moves
        }, { once: true });
    } else run();
})();
