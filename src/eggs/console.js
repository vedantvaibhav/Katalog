// Console art for the curious: a small K and an invitation. No hiring claims.
export function consoleArt() {
    const K = [
        '██╗  ██╗',
        '██║ ██╔╝',
        '█████╔╝ ',
        '██╔═██╗ ',
        '██║  ██╗',
        '╚═╝  ╚═╝'
    ].join('\n');
    try {
        console.log(`%c${K}`, 'color:#ff5b0f;font:12px/1.05 ui-monospace,Menlo,monospace');
        console.log('%ccatalog@ktlg%c — you look like someone who reads catalogs closely. Type %cktlg%c on the page.',
            'color:#ff5b0f;font-weight:700', 'color:inherit', 'color:#ff5b0f;font-weight:700', 'color:inherit');
        console.log('%cOr run ktlg.help() right here.', 'color:#999');
    } catch { /* a console that cannot style is fine */ }
}
