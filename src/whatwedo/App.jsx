// /how-it-works (formerly /what-we-do): what ctrl hands you, and the Warehouse everything is kept in (the owner, 2 Dec
// 2026: "What we do is the bigger land on which the Warehouse comes"; and, the same day: one
// header, what you get shown properly, everything connected to the Warehouse,
// then the brands, "anything not related to this, we remove"). White, the main text on the left.
// Every word keeps the owner's positioning rule: a brand's own pictures are the control (never
// bad, tired or stale), we make variations, test them against the control, and ship what beats it.
//   Hero       one headline, alone (Get.jsx)
//   Outcomes   what you get: three rows, each a picture that shows the thing itself (Visuals.jsx)
//   Bridge     one hairline row that ties the three to the Warehouse
//   Warehouse  #warehouse: its headline, then one pinned scroll that tells all of it as a chain,
//              each step leading to the next and the last handing back to the next round (Story.jsx)
//   Brands     the logos, then the band and the footer (Shell)
// /warehouse forwards to /how-it-works#warehouse (warehouse.html); the address lands on the chapter.
import { MotionConfig } from 'framer-motion';
import { Shell } from '../shared/Shell.jsx';
import { useLenis, useHashLanding } from './fx.jsx';
import { Hero, Outcomes, Bridge, Brands } from './Get.jsx';
import { Warehouse } from './Warehouse.jsx';
import './whatwedo.css';

export default function App() {
    useLenis();
    useHashLanding(['warehouse']);
    return (
        <MotionConfig reducedMotion="user">
            <Shell current="/how-it-works" band="Give it something to remember.">
                <Hero />
                <Outcomes />
                <Bridge />
                <Warehouse />
                <Brands />
            </Shell>
        </MotionConfig>
    );
}
