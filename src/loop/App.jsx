// /loop, "The loop" (was "The CRO loop"): the whole story once, flowing (the owner, 2 Dec 2026: "the loop and CRO
// merge into one"; /cro now forwards here), in the order the owner dictated the same day and
// trimmed after seeing it. White, KTLG's house style; the two held scenes glide on their own clock
// (time constant 0.45 s).
//   the ring (Wheel.jsx): the ring round the opening words, turning on its own, one circle at a time
//     playing its stage (Scenes.jsx); scrolling bursts it outward and away as the board comes up
//     (16 Dec 2026, the owner: no stage-by-stage explanation, "just move away to the section below")
//   → the board (held, Board.jsx: the board on top, the words centred under it): it lands as the
//     one control, "Your photo. Hundreds of takes." under it; then, the count and its
//     line together, 3 takes → 300 → 40 → 8 → 1 winner, the grid blurring away behind it
//   → tested where you sell (one small centred row of platform logos in their colours, platforms.js)
//   → proof (one headline, five numbers) → the band → the footer.
// The words keep to the owner's positioning: your pictures are the control, we test variations
// against it, a variation ships only if it beats it (never: your catalog is bad, tired, worse).
// Gone: the Warehouse line, the three channel cards, the weeks scene, the six routines, the human
// check's own section, "Then it runs again.", the two case cards, the closing pair of buttons and
// the "An illustration, not client data" tags (the owner asked for those off this page).
import { MotionConfig } from 'framer-motion';
import { Shell } from '../shared/Shell.jsx';
import { Wheel } from './Wheel.jsx';
import { Board } from './Board.jsx';
import { Platforms, Proof } from './Sections.jsx';
import { useLenis } from './fx.jsx';
import './loop.css';

export default function App() {
    useLenis();
    return (
        <MotionConfig reducedMotion="user">
            <Shell current="/loop" band="Put it on repeat.">
                <Wheel />
                <Board />
                <Platforms />
                <Proof />
            </Shell>
        </MotionConfig>
    );
}
