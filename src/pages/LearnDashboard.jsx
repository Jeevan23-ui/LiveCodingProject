import useResource from "../learn/useResource";
import { Link, useLocation } from "react-router-dom";
import interviewApi from "../api/interviewApi";
import workbook from "../assets/learn-workbook.webp";
import { curriculum, learningPaths, matchProblems, published, studyPlan } from "../learn/curriculum";
import { loadProgress } from "../learn/progress";
import TechniqueIcon from "../learn/TechniqueIcon";
import "../learn.css";

async function loadProblems(signal) {
    return (await interviewApi.get("/problems", { signal })).data;
}

function TechniqueCard({ item, entry, problems, progressKnown, state }) {
    const related = problems && matchProblems(item, problems);
    let status = "Lesson planned";
    if (item.lesson) status = entry?.completed ? "Completed" : entry ? "In progress" : "Lesson available";
    const action = entry?.completed ? "Review lesson" : entry ? "Continue lesson" : progressKnown ? "Start lesson" : "Open lesson";
    return <li className="phase-panel learn-card">
        <div className="learn-card-top"><span className="learn-symbol"><TechniqueIcon id={item.id} /></span>
            <span className="learn-difficulty">{item.difficulty}</span></div>
        <h3>{item.title}</h3><p>{item.description}</p>
        <div className="learn-card-status" data-status={status}>{status}</div>
        {item.lesson && <Link className="learn-lesson-link" to={`/learn/${item.id}`} state={state}
            aria-label={`${action}: ${item.title}`}>{action} <span aria-hidden="true">→</span></Link>}
        {related && <details className="learn-exercises">
            <summary>{related.length} practice {related.length === 1 ? "problem" : "problems"}</summary>
            {related.length > 0 && <ul>{related.map(problem => <li key={problem.id}>
                <Link to={`/problems/${problem.id}`}>{problem.title}</Link></li>)}</ul>}
        </details>}
    </li>;
}

export default function LearnDashboard() {
    const { state } = useLocation();
    const progress = useResource(loadProgress);
    const catalog = useResource(loadProblems);
    const plan = progress.status === "ready" ? studyPlan(progress.data) : null;
    const finished = plan?.completed === published.length;
    const callToAction = finished ? "Review a lesson" : plan?.current || plan?.completed ? "Continue learning" : "Start learning";
    return <main className="phase-page learn-page">
        <header className="learn-hero">
            <div className="learn-intro">
                <h1>Learn to think in <em>algorithms.</em></h1>
                <p>Trace a worked example, test your understanding, then use the same technique to solve a coding problem.</p>
                {plan && <Link className="btn btn-primary" to={`/learn/${plan.next.id}`} state={state}>{callToAction} <span aria-hidden="true">→</span></Link>}
            </div>
            <img className="learn-art" src={workbook} width="720" height="480" alt="" />
            <section className="learn-progress" aria-labelledby="learn-progress-heading">
                <h2 id="learn-progress-heading">Your learning progress</h2>
                {progress.status === "loading" && <p role="status">Loading your lessons…</p>}
                {progress.status === "error" && <><p role="alert">Your progress could not be loaded.</p><button className="phase-text-button" onClick={progress.retry}>Try again</button></>}
                {plan && <>
                    <p className="learn-total"><strong>{plan.completed} / {published.length}</strong> available lessons completed</p>
                    <progress className="phase-progress" aria-label="Available lessons completed" value={plan.completed} max={published.length} />
                    <p className="learn-next">{finished ? "Ready to review" : plan.current ? "Current lesson" : "Recommended lesson"}</p>
                    <strong>{plan.next.title}</strong>
                </>}
            </section>
        </header>
        <div className="learn-curriculum-heading"><h2>Your curriculum</h2>
            <nav aria-label="Learning paths">{learningPaths.map(path => <a href={`#${path.id}`} key={path.id}>{path.title}</a>)}</nav>
        </div>
        {catalog.status === "loading" && <p role="status">Loading practice problems…</p>}
        {catalog.status === "error" && <div className="learn-retry"><p role="alert">Practice links could not be loaded.</p>
            <button className="phase-text-button" onClick={catalog.retry}>Retry practice links</button></div>}
        {learningPaths.map(path => <section className="learn-path" id={path.id} key={path.id} aria-labelledby={`${path.id}-heading`}>
            <header><h2 id={`${path.id}-heading`}>{path.title}</h2><p>{path.description}</p></header>
            <ol className="learn-grid">{curriculum.filter(item => item.path === path.id).map(item =>
                <TechniqueCard key={item.id} item={item} entry={plan?.byId.get(item.id)} progressKnown={Boolean(plan)} problems={catalog.data} state={state} />
            )}</ol>
        </section>)}
    </main>;
}
