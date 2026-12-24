import { Link } from "react-router-dom";
import Brand from "../components/Brand";
import MentorArtwork from "../components/MentorArtwork";
import ThemeToggle from "../components/ThemeToggle";
import "../landing.css";

const features = [
    {
        title: "Learn a technique",
        copy: "Follow a lesson from its first worked example to related practice problems. Pick up at your saved stage.",
        icon: "M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14",
    },
    {
        title: "Trace an algorithm",
        copy: "Step through an example, change the input, and watch how the algorithm’s decisions change.",
        icon: "M3 4h5v5H3z M16 15h5v5h-5z M8 6.5h4v11h4",
    },
    {
        title: "Check your understanding",
        copy: "Answer questions about the technique, then put it into code in a guided exercise.",
        icon: "M8 4H5v17h14V4h-3 M8 3h8v4H8z m0 11 3 3 5-6",
    },
    {
        title: "Practice coding",
        copy: "Choose by topic or difficulty, write a solution, and run it against test cases.",
        icon: "m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18",
    },
    {
        title: "Get guided hints",
        copy: "Work through an approach one hint at a time and get help understanding failed submissions.",
        icon: "M21 11.5a6.5 6.5 0 0 1-6.5 6.5H8l-5 3V8.5A4.5 4.5 0 0 1 7.5 4h9A4.5 4.5 0 0 1 21 8.5zM8 9h8m-8 4h5",
    },
    {
        title: "Rehearse interviews",
        copy: "Practice technical and behavioral answers, then review feedback on how you responded.",
        icon: "M8 4h8v3a4 4 0 0 1-8 0zm4 7v5m-4 0h8m-5 4h2m3-14h3a2 2 0 0 1-2 3m-9-3H5a2 2 0 0 0 2 3",
    },
];

export default function Landing() {
    return (
        <div className="landing">
            <a className="skip-link" href="#landing-main">Skip to content</a>
            <header className="landing-header">
                <Brand to="/" />
                <nav className="landing-nav" aria-label="Main">
                    <a href="#features">Features</a>
                    <Link to="/problems">Practice</Link>
                    <Link to="/prep">Interview Studio</Link>
                </nav>
                <div className="landing-actions">
                    <ThemeToggle />
                    <Link className="btn" to="/login">Sign in</Link>
                    <Link className="btn btn-primary landing-header-cta" to="/register">Get started</Link>
                </div>
            </header>
            <main id="landing-main" tabIndex={-1}>
                <section className="landing-hero" aria-labelledby="landing-title">
                    <div className="landing-copy">
                        <h1 id="landing-title">Prepare for coding interviews with an <span>AI tutor</span> by your side</h1>
                        <p>Solve coding problems, work through guided hints, and rehearse your answers with AI feedback.</p>
                        <div className="landing-hero-actions">
                            <Link className="btn btn-primary" to="/register">Start practicing <span aria-hidden="true">→</span></Link>
                        </div>
                    </div>
                    <MentorArtwork sizes="(max-width: 800px) calc(100vw - 32px), (max-width: 2400px) 51vw, 1220px" />
                </section>
                <section className="landing-features" id="features" aria-labelledby="features-title">
                    <h2 id="features-title">From your first lesson to interview practice</h2>
                    <ul>
                        {features.map(({ title, copy, icon }) => (
                            <li key={title}>
                                <span className="landing-feature-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
                                </span>
                                <div><h3>{title}</h3><p>{copy}</p></div>
                            </li>
                        ))}
                    </ul>
                </section>
            </main>
        </div>
    );
}
