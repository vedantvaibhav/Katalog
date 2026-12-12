// The Warehouse, the big chapter of /how-it-works (it was its own page, /warehouse, which now
// forwards to /how-it-works#warehouse). Its headline with one subtext in plain words (what it is,
// and why it matters: every round starts smarter than the last), then the whole of it as one
// pinned scroll (Story.jsx), a chain in which each step picks up where the last one ended:
// SKU → control and variations → tests → winner → traits → next round.
// The wrapper carries id="warehouse", where the address lands.
import { Rise } from '../shared/Rise.jsx';
import { Story } from './Story.jsx';

export function Warehouse() {
    return (
        <div id="warehouse" className="wh-chapter">
            <section className="wrap" aria-labelledby="wh-h">
                <div className="intro">
                    <Rise as="h2" id="wh-h" className="intro-h hd-xl">The Warehouse.</Rise>
                    <Rise as="p" i={1} className="intro-p t-body">It remembers what won and why. So the next round starts smarter.</Rise>
                </div>
            </section>
            <Story />
        </div>
    );
}
