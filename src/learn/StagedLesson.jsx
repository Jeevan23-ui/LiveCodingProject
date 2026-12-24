import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import api from "../api/api";
import { curriculum, studyPlan } from "./curriculum";
import { loadProgress, trackProgressRequest } from "./progress";
import TracePlayer from "./TracePlayer";
import { GuidedExercise, KnowledgeCheck, RelatedPractice } from "./StageActivities";
import "./stages.css";

function StageNav({ stages, progress, busy, move }) {
    return <nav className="stage-nav phase-panel" aria-label="Lesson stages"><h2>Lesson stages</h2>
        <label className="stage-picker">Lesson stage
            <select className="inp" value={progress.current} disabled={busy} onChange={event => move(event.target.value)}>
                {stages.map((stage, i) => <option key={stage.id} value={stage.id}>{i + 1}. {stage.title}{progress.stages.includes(stage.id) ? " · Completed" : ""}</option>)}
            </select>
        </label>
        <ol>{stages.map((stage, i) => {
            const done = progress.stages.includes(stage.id);
            return <li key={stage.id}><button type="button" disabled={busy} onClick={() => move(stage.id)}
                aria-current={progress.current === stage.id ? "step" : undefined}>
                <span className="stage-marker" data-done={done}>{done ? "✓" : i + 1}</span>{stage.title}
                {done && <span className="sr-only">Completed</span>}</button></li>;
        })}</ol></nav>;
}

function Completion({ course, progress, submit, busy, move }) {
    const [next, setNext] = useState(null);
    const complete = progress.stages.includes("finish");
    useEffect(() => {
        if (!progress.completed) return;
        const controller = new AbortController();
        loadProgress(controller.signal).then(rows => {
            if (!controller.signal.aborted) {
                const plan = studyPlan(rows);
                if (plan.next.id !== course.id && !plan.byId.get(plan.next.id)?.completed) setNext(plan.next);
            }
        }).catch(() => {});
        return () => controller.abort();
    }, [course.id, progress.completed]);
    const remaining = course.stages.filter(stage => stage.required && !progress.stages.includes(stage.id));
    return <div className="stage-summary">
        <p>Last guided run <strong>{progress.exerciseTotal == null ? "No run yet" : `${progress.exerciseScore} / ${progress.exerciseTotal}`}</strong></p>
        <p>Last assessment <strong>{progress.assessmentScore == null ? "No score yet" : `${progress.assessmentScore} / ${course.stages.find(s => s.kind === "assessment").questions.length}`}</strong></p>
        {remaining.length > 0 && <div><h3>Still to complete</h3><ul>{remaining.map(stage => <li key={stage.id}><button className="phase-text-button" disabled={busy} onClick={() => move(stage.id)}>{stage.title} →</button></li>)}</ul></div>}
        {complete ? <p className="phase-feedback" data-tone="success">Lesson completed. Your progress is saved.</p>
            : <button className="btn btn-primary" disabled={busy || remaining.length > 0} onClick={() => submit("action", { type: "finish" })}>Finish lesson</button>}
        {next && <Link className="phase-text-button" to={`/learn/${next.id}`}>Next lesson: {next.title} →</Link>}
    </div>;
}

export default function StagedLesson({ course, workspace }) {
    const technique = curriculum.find(item => item.id === course.id);
    const { profileState } = useOutletContext();
    const email = profileState.profile.email;
    const draftKey = `lesson-draft:${email}:${course.id}`;
    const [draft, updateDraft] = useState(() => sessionStorage.getItem(draftKey));
    const [progress, setProgress] = useState(null);
    const [attempt, setAttempt] = useState(0);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);
    const endpoint = "/user/lessons/" + course.id;
    const heading = useRef(null);
    useEffect(() => {
        let active = true;
        trackProgressRequest(api.post(endpoint + "/action", { type: "open" }))
            .then(({ data }) => { if (active) setProgress(data.progress); })
            .catch(() => { if (active) setError("Could not open your saved lesson."); });
        return () => { active = false; };
    }, [endpoint, attempt]);
    async function submit(path, body) {
        if (pending.current) return;
        pending.current = true;
        setBusy(true);
        setError("");
        try {
            const { data } = await trackProgressRequest(api.post(endpoint + "/" + path, body));
            setProgress(data.progress);
            return data;
        } catch (failure) {
            setError(path === "exercise" && failure.response?.status === 503
                ? "The code runner is unavailable. Your draft is here. Try Run checks again."
                : "Could not save this action. Try it again.");
        } finally { pending.current = false; setBusy(false); }
    }
    async function move(id) {
        if (id === progress.current) return;
        if (await submit("action", { type: "move", stage: id })) heading.current?.focus();
    }
    const index = course.stages.findIndex(s => s.id === progress?.current);
    const stage = course.stages[index];
    return <main className="phase-page staged-page">
        <div className="phase-actions"><Link className="phase-back" to="/learn" state={{ workspace }}>All technique lessons</Link>
            {workspace && <Link className="phase-back" to={workspace.path} state={workspace.state}>Return to {workspace.title}</Link>}</div>
        <header className="phase-heading"><div><h1>{technique.title}</h1><p>{technique.difficulty} · {technique.description}</p></div>
            {progress && <div className="stage-progress">{progress.stages.length} of {course.stages.length} stages completed
                <progress className="phase-progress" aria-label="Stages completed" value={progress.stages.length} max={course.stages.length} /></div>}</header>
        {error && <div role="alert" className="phase-feedback" data-tone="error">{error} {!progress && <button className="btn" onClick={() => { setError(""); setAttempt(n => n + 1); }}>Retry</button>}</div>}
        {!progress && !error && <p role="status">Opening your saved lesson…</p>}
        {stage && <div className="stage-layout">
            <StageNav stages={course.stages} progress={progress} busy={busy} move={move} />
            <section className="stage-main phase-panel" aria-labelledby="stage-heading">
                <span className="stage-number">Stage {index + 1} of {course.stages.length}</span>
                <h2 id="stage-heading" tabIndex="-1" ref={heading}>{stage.title}</h2>
                {progress.completed && !progress.stages.includes("finish") && <p className="phase-note">Your earlier lesson completion is saved. You can work through the expanded lesson at your own pace.</p>}
                <div className="stage-body" key={stage.id}>
                    {stage.kind === "concept" && course.id !== "two-pointers" && <p className="phase-note">
                        {technique.prerequisites.length ? <>Builds on {technique.prerequisites.map((id, i) =>
                            <span key={id}>{i > 0 && ", "}<Link to={`/learn/${id}`}>{curriculum.find(item => item.id === id).title}</Link></span>)}.</>
                            : "Before starting, know how to read a list, compare two numbers and assign a variable."}
                    </p>}
                    {stage.intro && <p>{stage.intro}</p>}
                    {stage.diagram && <div className="trace-board"><ol className="trace-array" aria-label="Compare the outside letters first">{stage.diagram.map((letter, i) =>
                        <li key={i} data-active={i === 0 || i === stage.diagram.length - 1}><small>i = {i}</small><strong>{letter}</strong><span>{i === 0 ? "left" : i === stage.diagram.length - 1 ? "right" : ""}</span></li>)}</ol></div>}
                    {stage.paragraphs?.map(text => <p key={text}>{text}</p>)}
                    {stage.demo && <TracePlayer demo={stage.demo} demos={stage.demos} walkthrough={stage.kind === "walkthrough"} />}
                    {stage.questions && <KnowledgeCheck stage={stage} busy={busy} submit={submit} />}
                    {stage.exercise && <GuidedExercise stage={stage} busy={busy} submit={submit} progress={progress} draft={draft}
                        setDraft={value => { updateDraft(value); sessionStorage.setItem(draftKey, value); }} />}
                    {stage.kind === "practice" && <><RelatedPractice technique={technique} email={email} />
                        <button className="btn" disabled={busy || progress.stages.includes(stage.id)}
                            onClick={() => submit("action", { type: "review-practice" })}>{progress.stages.includes(stage.id) ? "Practice list reviewed" : "Mark practice list reviewed"}</button></>}
                    {stage.kind === "finish" && <Completion {...{ course, progress, submit, busy, move }} />}
                </div>
                <footer className="stage-footer"><button className="btn" disabled={busy || index === 0} onClick={() => move(course.stages[index - 1].id)}>Previous stage</button>
                    {index < course.stages.length - 1 && <button className="btn btn-primary" disabled={busy} onClick={() => move(course.stages[index + 1].id)}>Next stage →</button>}</footer>
            </section>
        </div>}
    </main>;
}
