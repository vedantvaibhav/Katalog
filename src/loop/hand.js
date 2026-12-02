// The hand-over from the wheel to the board (the owner, 2 Dec 2026: not the whole circle, "just
// one picture that sort of goes inside"). Once the wheel's last stage has held, the winner on its
// shelf leaves the scene and goes down the page into the board, which follows the wheel directly:
// it arrives in the middle of the board as the board comes to rest, with the headline under it.
// The picture that travels is the board's own (Board.jsx draws it and works out how far it has
// come, from where the board is on the screen). This is the little the two scenes share:
//   DROP  how long the wheel stays held while the picture sets off, in viewport heights; the
//         board then has one more viewport height to come up, so the whole way is DROP + 1
//   p     how far the picture has come: 0 on the shelf, 1 in the board (the board writes it,
//         gliding as everything on the page does; the wheel hides the shelf's picture meanwhile)
//   el    where the shelf's picture is (the wheel writes it)
// snappier at the owner's word (2 Dec 2026): a shorter hold, and the picture lands with a fifth of
// the way still to go and catches up quicker than the rest of the page (Board.jsx: LAND, TAU_HAND)
export const DROP = 0.35;
export const hand = { p: 0, el: null };
