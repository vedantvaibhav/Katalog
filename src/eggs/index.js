// Site-wide Easter eggs. Owned by the Easter eggs stream. Must be safe to call on every page,
// including the vanilla home (src/main entry imports it too). No network calls.
export function startEggs() {
    if (window.__eggs) return;
    window.__eggs = true;
    console.log('%ccatalog@ktlg', 'font: 32px "Bebas Neue", sans-serif; color: #ff5b0f');
}
