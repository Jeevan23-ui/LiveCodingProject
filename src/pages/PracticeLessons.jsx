import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import interviewApi from "../api/interviewApi";
import LessonBlocks from "../learn/LessonBlocks";
import { lessons } from "../practiceLessons";
import { recordActivity } from "../learn/progress";
import LearnDashboard from "./LearnDashboard";
import StagedLesson from "../learn/StagedLesson";
import "../practice.css";

function DirectPracticeLink({ title, level }) {
    const [problemId, setProblemId] = useState(undefined);
    const search = new URLSearchParams({ q: title, path: level });

    useEffect(() => {
        const controller = new AbortController();
        interviewApi.get("/problems", { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return;
                const problem = Array.isArray(data) && data.find(item => item.title === title);
                setProblemId(problem?.id ?? null);
            })
            .catch(() => {
                if (!controller.signal.aborted) setProblemId(null);
            });
        return () => controller.abort();
    }, [title]);

    if (problemId === undefined) return <button type="button" className="btn" disabled>Finding {title}…</button>;
    if (problemId === null) return <Link className="btn" to={`/problems?${search}`}>Find {title} in Practice</Link>;

    return (
        <Link className="btn" to={`/problems/${problemId}`} state={{ practiceLevel: level }}>
            Practise {title}
        </Link>
    );
}

function Lesson({ id, lesson, workspace }) {
    const [activity, setActivity] = useState("OPENED");
    const [attempt, setAttempt] = useState(0);
    const [saveStatus, setSaveStatus] = useState("saving");
    useEffect(() => {
        let active = true;
        setSaveStatus("saving");
        recordActivity(id, activity).then(() => {
            if (active) setSaveStatus("saved");
        }).catch(() => {
            if (active) setSaveStatus("error");
        });
        return () => { active = false; };
    }, [id, activity, attempt]);
    const practiceSearch = new URLSearchParams({ q: lesson.problem, path: lesson.level });

    return (
        <main className="phase-page">
            <Link className="phase-back" to="/learn" state={{ workspace }}>All technique lessons</Link>
            <header className="phase-heading">
                <div><h1>{lesson.title}</h1><p>{lesson.description}</p></div>
            </header>
            <section className="phase-panel lesson-panel">
                <h2>Worked example</h2>
                <LessonBlocks lesson={lesson} onComplete={() => setActivity("COMPLETED")} />
                {saveStatus === "saved" && activity === "COMPLETED" && <p className="phase-feedback" data-tone="success" role="status">Lesson completed. Your progress is saved.</p>}
                {saveStatus === "error" && <div><p role="alert">Your lesson progress could not be saved.</p>
                    <button className="phase-text-button" onClick={() => setAttempt(value => value + 1)}>Retry saving</button></div>}
                <div className="phase-actions">
                    {workspace && <Link className="btn btn-primary" to={workspace.path} state={workspace.state}>Return to {workspace.title}</Link>}
                    {lesson.directPractice
                        ? workspace?.title !== lesson.problem && <DirectPracticeLink title={lesson.problem} level={lesson.level} />
                        : <Link className="btn" to={`/problems?${practiceSearch}`}>Practise {lesson.problem}</Link>}
                </div>
            </section>
        </main>
    );
}

export default function PracticeLessons() {
    const { slug } = useParams();
    const { state } = useLocation();
    if (slug && Object.hasOwn(lessons, slug)) {
        if (lessons[slug].course) return <StagedLesson key={slug} course={lessons[slug].course} workspace={state?.workspace} />;
        return <Lesson key={slug} id={slug} lesson={lessons[slug]} workspace={state?.workspace} />;
    }
    return <LearnDashboard />;
}
