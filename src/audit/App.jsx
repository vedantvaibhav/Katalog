import { Shell } from '../shared/Shell.jsx';
export default function App() {
    return (
        <Shell current="/audit">
            <section className="wrap py-[var(--gap)]"><h1 className="h-page">Catalog audit<span className="dot">.</span></h1></section>
        </Shell>
    );
}
