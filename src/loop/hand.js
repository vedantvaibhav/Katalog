// The hand-over from the wheel to the board (the owner, 2 Dec 2026: not the whole circle, "just
// one picture that sort of goes inside"). Once the wheel's last stage has held, the winner on its
// shelf leaves the scene and goes down the page into the board, where it is the control the board
// starts from. The picture that travels is the board's own (Board.jsx draws it); this is the little
// the two scenes share: the wheel says how far the picture has gone (`p`, 0 on the shelf, 1 in the
// board, gliding as everything on the page does) and where the shelf's picture is (`el`).
export const hand = { p: 0, el: null };
