import { Shell } from '../shared/Shell.jsx';
export default function App() {
    return (
        <Shell current="/loop">
            <section className="wrap py-[var(--gap)]"><h1 className="h-page">The loop<span className="dot">.</span></h1></section>
        </Shell>
    );
}
