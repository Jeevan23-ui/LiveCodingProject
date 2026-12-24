import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Editor from "@monaco-editor/react";
import { Difficulty } from "../components/PracticeMeta";
import interviewApi from "../api/interviewApi";
import prepApi from "../api/prepApi";
import { useTheme } from "../theme";
import { matchProblems } from "./curriculum";

export function KnowledgeCheck({ stage, submit, busy }) {
    const [answers, setAnswers] = useState({});
    const [result, setResult] = useState(null);
    async function check(event) {
        event.preventDefault();
        const reply = await submit("action", { type: "check", stage: stage.id, answers: stage.questions.map((_, i) => answers[i]) });
        if (reply) setResult(reply);
    }
    return <form className="stage-check" onSubmit={check}>
        {stage.questions.map((q, i) => <fieldset key={q.prompt} disabled={busy}>
            <legend>{q.prompt}</legend>
            {q.options.map((option, j) => <label key={option}><input type="radio" name={stage.id + i}
                checked={answers[i] === j} onChange={() => { setAnswers({ ...answers, [i]: j }); setResult(null); }} />{option}</label>)}
            {result && <p data-tone={result.correct[i] ? "success" : "warning"} className="phase-feedback">
                <strong>{result.correct[i] ? "Correct." : "Look again."}</strong> {q.why}</p>}
        </fieldset>)}
        <button className="btn" disabled={busy || Object.keys(answers).length !== stage.questions.length}>{stage.kind === "assessment" ? "Score assessment" : "Check answer"}</button>
        {result && <p role="status">{result.message}</p>}
    </form>;
}

export function GuidedExercise({ stage, submit, busy, progress, draft, setDraft }) {
    const { exercise } = stage;
    const code = draft ?? exercise.starter;
    const theme = useTheme();
    const [feedback, setFeedback] = useState("");
    const [hints, setHints] = useState([]);
    const [hintBusy, setHintBusy] = useState(false);
    const [hintError, setHintError] = useState("");
    async function run() {
        setFeedback("");
        const reply = await submit("exercise", { code });
        if (reply) setFeedback(reply.message);
    }
    async function hint() {
        setHintBusy(true);
        setHintError("");
        try {
            const { data } = await prepApi.post("/tutor/hint", {
                problem_title: exercise.title, problem_description: exercise.description,
                code, language: "python", focus: "beginner", level: hints.length + 1,
                previous_hint: hints.at(-1) || "", has_draft: code !== exercise.starter,
                last_verdict: feedback ? (progress.exerciseScore === progress.exerciseTotal ? "Accepted" : "Wrong answer") : null,
                last_output: feedback || null,
            });
            setHints(list => [...list, data.hint]);
        } catch { setHintError("The tutor could not respond. Try the hint again."); }
        finally { setHintBusy(false); }
    }
    return <div className="stage-exercise"><h3>{exercise.title}</h3><p>{exercise.description}</p>
        <p className="stage-example">{exercise.example}</p>
        <div className="hash-exercise-editor"><Editor height="17rem" language="python" theme={theme === "dark" ? "vs-dark" : "vs"}
            value={code} onChange={value => { setDraft(value ?? ""); setFeedback(""); }}
            options={{ ariaLabel: "Guided Python exercise", readOnly: busy, minimap: { enabled: false }, scrollBeyondLastLine: false }} /></div>
        <div className="stage-controls"><button className="btn btn-primary" disabled={busy || !code.trim() || code.length > 8000} onClick={run}>Run checks</button>
            <button className="btn" disabled={hintBusy || hints.length >= 3} onClick={hint}>{hintBusy ? "Getting hint…" : "Get a tutor hint"}</button></div>
        {code.length > 8000 && <p role="alert">Shorten your code to 8,000 characters.</p>}
        {progress.exerciseTotal != null && <p role="status">Last run: {progress.exerciseScore} of {progress.exerciseTotal} checks passed. {feedback}</p>}
        {hintError && <p role="alert">{hintError}</p>}
        {hints.length > 0 && <ol className="stage-hints">{hints.map((hint, i) => <li key={i}><strong>Hint {i + 1}</strong> {hint}</li>)}</ol>}
    </div>;
}

export function RelatedPractice({ technique, email }) {
    const [rows, setRows] = useState(null);
    const [error, setError] = useState(false);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        const config = { signal: controller.signal };
        Promise.all([interviewApi.get("/problems", config), interviewApi.get("/submissions/user/" + encodeURIComponent(email), config)])
            .then(([catalog, history]) => {
                if (controller.signal.aborted) return;
                setRows(matchProblems(technique, catalog.data).map(problem => {
                    const attempts = history.data.filter(row => String(row.problemId) === String(problem.id));
                    const status = attempts.some(row => row.verdict === "ACCEPTED") ? "Solved" : attempts.length ? "Attempted" : "Unstarted";
                    return { ...problem, status };
                }));
            }).catch(() => { if (!controller.signal.aborted) setError(true); });
        return () => controller.abort();
    }, [technique, email, attempt]);
    if (error) return <div role="alert">Could not load practice history. <button className="btn" onClick={() => { setError(false); setAttempt(n => n + 1); }}>Retry</button></div>;
    if (!rows) return <p role="status">Loading your practice history…</p>;
    return <ul className="stage-problems">{rows.map(problem => <li key={problem.id}>
        <Link to={`/problems/${problem.id}`} state={{ practiceLevel: technique.lesson.level }}>{problem.title}</Link><Difficulty value={problem.difficulty} /><span>{problem.status}</span></li>)}
        {!rows.length && <li>No mapped problems are available in this catalogue yet.</li>}</ul>;
}
