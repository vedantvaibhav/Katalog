// What the wheel and the board share. Until 17 Dec 2026 the winner on the wheel's last shelf flew down
// the page into the board; the owner then asked for the board's picture to "appear once the whole loop
// goes away" instead, so nothing travels: the wheel keeps its picture and leaves with the page, and the
// board's control fades in once the board is up (Board.jsx, SHOW_AT).
//   DROP  how long the wheel stays held after its last stage while its line and other circles fade, in
//         viewport heights
//   p, el left from the hand-over: p stays 0, so the wheel never hides its shelf's picture
export const DROP = 0.35;
export const hand = { p: 0, el: null };
