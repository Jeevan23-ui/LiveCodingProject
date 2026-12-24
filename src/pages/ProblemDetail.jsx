import PracticeLevel, { prerequisites, savedLevel } from "../components/PracticeLevel";
import { lessonForProblem, lessons } from "../practiceLessons";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import Editor, { loader } from "@monaco-editor/react";
import interviewApi from "../api/interviewApi";
import prepApi from "../api/prepApi";
import { Difficulty, topicLabel } from "../components/PracticeMeta";
import { useTheme } from "../theme";
import "../practice.css";

loader.config({ paths: { vs: process.env.PUBLIC_URL + "/monaco/vs" } });

const LANGUAGE_LABELS = { python: "Python", java: "Java", cpp: "C++" };

function verdictLabel(verdict) {
    const label = (verdict || "ERROR").replaceAll("_", " ").toLowerCase();
    return label.charAt(0).toUpperCase() + label.slice(1);
}
const MONACO_LANG = { python: "python", java: "java", cpp: "cpp" };


function defineLabThemes(monaco) {
    monaco.editor.defineTheme("lab-light", {
        base: "vs",
        inherit: true,
        rules: [],
        colors: {
            "editor.background": "#FFFEFB",
            "editorGutter.background": "#F8F6F2",
            "editor.lineHighlightBackground": "#EDE9FE",
            "editorLineNumber.foreground": "#746E66",
            "editorLineNumber.activeForeground": "#6D28D9",
            "editorCursor.foreground": "#6D28D9",
        },
    });
    monaco.editor.defineTheme("lab-dark", {
        base: "vs-dark",
        inherit: true,
        rules: [
            { token: "comment", foreground: "8CB77B" },
            { token: "keyword", foreground: "79B6F0" },
        ],
        colors: {
            "editor.background": "#27272A",
            "editorGutter.background": "#18181B",
            "editor.lineHighlightBackground": "#303035",
            "editorLineNumber.foreground": "#A6A2AA",
            "editorLineNumber.activeForeground": "#D4C0FF",
            "editorCursor.foreground": "#D4C0FF",
        },
    });
}

function buildStarter(problem, language) {
    if (language === "python") {
        return problem.functionSignature
            ? `${problem.functionSignature}\n    # write your code here\n    pass\n`
            : "# not available for this problem in Python";
    }
    if (language === "java") {
        return problem.starterCodeJava || "// not available for this problem in Java";
    }
    if (language === "cpp") {
        return problem.starterCodeCpp || "// not available for this problem in C++";
    }
    return "";
}

function draftKey(id, language) {
    const account = localStorage.getItem("practiceAccount") || localStorage.getItem("token")?.slice(-20);
    return account ? JSON.stringify(["practice-draft", account, id, language]) : null;
}

function loadDraft(id, language, problem) {
    const key = draftKey(id, language);
    return (key && localStorage.getItem(key)) ?? buildStarter(problem, language);
}

function attemptSummary(attempt) {
    const counts = attempt.output?.match(/Passed (\d+\/\d+) test cases\.\s*$/);
    return verdictLabel(attempt.verdict) + (counts ? ` (${counts[1]} passed)` : "");
}

function ProblemWorkspace({ id, catalogSearch, initialLevel, resume }) {
    const theme = useTheme();
    const catalogPath = `/problems${catalogSearch}`;
    const [problem, setProblem] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [view, setView] = useState(resume ? "tutor" : "problem");
    const [reference, setReference] = useState(resume ? "tutor" : "problem");
    const tutorHeading = useRef(null);
    const [submissionDraft, setSubmissionDraft] = useState(null);
    const initialLanguage = Object.hasOwn(LANGUAGE_LABELS, resume?.language) ? resume.language : "python";
    const [language, setLanguage] = useState(initialLanguage);
    const [code, setCode] = useState("");
    const [focus, setFocus] = useState(() => initialLevel || savedLevel() || "beginner");
    const [result, setResult] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [lastGraded, setLastGraded] = useState(null);
    const [hintBaseline, setHintBaseline] = useState(null);

    const [items, setItems] = useState([]);
    const [tutorBusy, setTutorBusy] = useState("");
    const [tutorError, setTutorError] = useState("");

    const [suggestInput, setSuggestInput] = useState("");
    const [suggestOutput, setSuggestOutput] = useState("");
    const [suggestBusy, setSuggestBusy] = useState(false);
    const [suggestMessage, setSuggestMessage] = useState("");
    const [suggestError, setSuggestError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        interviewApi.get(`/problems/${id}`, { signal: controller.signal }).then(({ data }) => {
            setProblem(data);
            setCode(loadDraft(id, initialLanguage, data));
        }).catch(() => {
            if (!controller.signal.aborted) setLoadError("Could not load this problem. Try again.");
        });
        return () => controller.abort();
    }, [id, initialLanguage, loadAttempt]);

    const handleLanguageChange = (e) => {
        const lang = e.target.value;
        setLanguage(lang);
        setLastGraded(null);
        setHintBaseline(null);
        setItems([]);
        setResult(null);
        setSubmissionDraft(null);
        setTutorError("");
        if (problem) setCode(loadDraft(id, lang, problem));
    };

    const handleSubmit = async (sampleOnly = false) => {
        if (submitting) return;
        setView("code");
        setSubmitting(true);
        setResult(null);
        setSubmissionDraft({ language, code, sampleOnly });
        try {
            const res = await interviewApi.post(sampleOnly ? "/submissions?sampleOnly=true" : "/submissions", { problemId: Number(id), code, language });
            const attempt = { ...res.data, code, language };
            if (!sampleOnly) {
                if (hintBaseline && code.trim() !== hintBaseline.code.trim()) {
                    if (hintBaseline.verdict) attempt.beforeHint = attemptSummary(hintBaseline);
                    setHintBaseline(null);
                }
                setLastGraded(attempt);
            }
            setResult(attempt);
        } catch (err) {
            setResult({ verdict: "ERROR", runnerError: true, output: err.response?.status === 503
                ? "The code runner is unavailable. Please try submitting again later."
                : err.response?.status === 409 ? err.response.data : "Something went wrong submitting." });
        }
        setSubmitting(false);
    };

    const hintCount = items.filter((item) => item.type === "hint").length;
    const canExplain = result !== null && !result.runnerError && result.verdict !== "ACCEPTED";
    const canReveal = lastGraded?.verdict === "ACCEPTED";
    const hints = items.filter(item => item.type === "hint");
    const latestHint = hints[hints.length - 1];
    const explained = items.some(item => item.type === "explanation" && item.number === hintCount);

    const handleGetHint = async (explain = false) => {
        if (tutorBusy || submitting || (explain && !latestHint)) return;
        setTutorBusy(explain ? "explanation" : "hint");
        setTutorError("");
        try {
            const context = lastGraded?.code === code ? lastGraded : null;
            const res = await prepApi.post("/tutor/hint", {
                problem_title: problem.title,
                problem_description: problem.description,
                language,
                code,
                has_draft: Boolean(code.trim()) && code.trim() !== buildStarter(problem, language).trim(),
                level: explain ? hintCount : hintCount + 1, focus,
                explain, previous_hint: latestHint?.text || "",
                last_verdict: context?.verdict || null,
                last_output: context?.output || null,
            });
            if (res.data.fallback) setTutorError(res.data.hint);
            else {
                setItems(prev => [...prev, { type: explain ? "explanation" : "hint", number: explain ? hintCount : hintCount + 1, text: res.data.hint }]);
                if (!explain) setHintBaseline(context || { code });
            }
        } catch (err) {
            setTutorError(err.response?.data?.detail || "The tutor could not respond. Try again.");
        }
        setTutorBusy("");
    };

    const handleExplainError = async () => {
        if (!result || !submissionDraft || tutorBusy) return;
        setTutorBusy("error");
        setTutorError("");
        try {
            const res = await prepApi.post("/tutor/explain-error", {
                problem_title: problem.title,
                problem_description: problem.description,
                language: submissionDraft.language,
                code: submissionDraft.code,
                verdict: result.verdict,
                output: result.output,
            });
            if (res.data.fallback) setTutorError(res.data.explanation);
            else setItems((prev) => [...prev, { type: "error", text: res.data.explanation }]);
        } catch (err) {
            setTutorError(err.response?.data?.detail || "The tutor could not respond. Try again.");
        }
        setTutorBusy("");
    };

    const handleRevealSolution = async () => {
        const sure = window.confirm("This shows the full solution. Are you sure you want to see it?");
        if (!sure) return;

        setTutorBusy("solution");
        setTutorError("");
        try {
            const res = await prepApi.post("/tutor/solution", {
                problem_title: problem.title,
                problem_description: problem.description,
                language,
                starter_code: buildStarter(problem, language),
            });
            if (res.data.fallback) setTutorError(res.data.solution);
            else setItems((prev) => [...prev, { type: "solution", text: res.data.solution }]);
        } catch (err) {
            setTutorError(err.response?.data?.detail || "The tutor could not respond. Try again.");
        }
        setTutorBusy("");
    };

    const handleSuggest = async () => {
        if (!suggestInput.trim() || !suggestOutput.trim()) {
            setSuggestError("Fill in both the input and the expected output.");
            return;
        }
        setSuggestBusy(true);
        setSuggestError("");
        setSuggestMessage("");
        try {
            const res = await interviewApi.post(`/problems/${id}/testcases`, {
                input: suggestInput,
                expectedOutput: suggestOutput,
            });
            setSuggestMessage(
                res.data.status === "APPROVED"
                    ? "Added and approved (you are the admin)."
                    : "Sent! The admin will review it. It is used for grading only after approval."
            );
            setSuggestInput("");
            setSuggestOutput("");
        } catch (err) {
            setSuggestError("Could not send the test case. Please try again.");
        }
        setSuggestBusy(false);
    };

    function openTutor() {
        setView("tutor");
        setReference("tutor");
    }

    if (loadError || !problem) {
        return (
            <main className="phase-page workspace-page">
                <Link className="phase-back" to={catalogPath}>← Practice problems</Link>
                <div className="phase-panel phase-empty">
                    <h1>{loadError ? "Problem unavailable" : "Coding workspace"}</h1>
                    {loadError ? (
                        <>
                            <p role="alert">{loadError}</p>
                            <button type="button" className="btn" onClick={() => {
                                setLoadError("");
                                setLoadAttempt(attempt => attempt + 1);
                            }}>Try again</button>
                        </>
                    ) : <p role="status">Loading problem…</p>}
                </div>
            </main>
        );
    }

    let hintNumber = 0;
    const lesson = lessonForProblem(problem.title, focus);

    return (
        <main className="phase-page workspace-page">
            <Link className="phase-back" to={catalogPath}>← Practice problems</Link>
            <header className="phase-heading workspace-heading">
                <div>
                    <h1>{problem.title}</h1>
                    <p className="workspace-meta"><Difficulty value={problem.difficulty} /><span>{prerequisites(problem.title, focus) || topicLabel(problem.topic)}</span></p>
                </div>
            </header>

            <div className="work-mobile-nav phase-switch" role="group" aria-label="Workspace view">
                <button type="button" aria-pressed={view === "problem"} aria-controls="work-statement" onClick={() => {
                    setView("problem");
                    setReference("problem");
                }}>Problem</button>
                <button type="button" aria-pressed={view === "code"} aria-controls="work-editor" onClick={() => setView("code")}>Code &amp; results</button>
                <button type="button" aria-pressed={view === "tutor"} aria-controls="work-tutor" onClick={openTutor}>AI tutor{items.length ? ` (${items.length})` : ""}</button>
            </div>

            <div className="work-layout">
                <div className="phase-panel work-reference" data-mobile-hidden={view === "code"}>
                    <div className="work-panel-switch phase-switch" role="group" aria-label="Reference panel">
                        <button type="button" aria-pressed={reference === "problem"} aria-controls="work-statement" onClick={() => setReference("problem")}>Problem statement</button>
                        <button type="button" aria-pressed={reference === "tutor"} aria-controls="work-tutor" onClick={openTutor}>AI tutor{items.length ? ` (${items.length})` : ""}</button>
                    </div>
                    <section className="work-reference-body" id="work-statement" aria-labelledby="statement-title"
                        data-desktop-hidden={reference !== "problem"} data-mobile-hidden={view !== "problem"}>
                        <h2 id="statement-title">Problem statement</h2>
                        <p className="work-description">{problem.description}</p>
                        <h3>Example</h3>
                        <div className="work-example">
                            <div><p>Sample input</p><pre>{problem.sampleInput}</pre></div>
                            <div><p>Sample output</p><pre>{problem.sampleOutput}</pre></div>
                        </div>
                        <details className="work-disclosure">
                            <summary>Suggest a test case</summary>
                            <p>Use the same format as the sample input. An admin reviews suggestions before they’re used for grading.</p>
                            <div className="phase-field">
                                <label htmlFor="suggest-input">Input</label>
                                <textarea id="suggest-input" value={suggestInput} onChange={event => setSuggestInput(event.target.value)} rows={3} className="inp py-2 font-mono" />
                            </div>
                            <div className="phase-field">
                                <label htmlFor="suggest-output">Expected output</label>
                                <textarea id="suggest-output" value={suggestOutput} onChange={event => setSuggestOutput(event.target.value)} rows={3} className="inp py-2 font-mono" />
                            </div>
                            <button className="btn" type="button" onClick={handleSuggest} disabled={suggestBusy}>{suggestBusy ? "Sending…" : "Send for review"}</button>
                            {suggestMessage && <p role="status" className="text-mint">{suggestMessage}</p>}
                            {suggestError && <p role="alert" className="text-coral">{suggestError}</p>}
                        </details>
                    </section>

                    <section className="work-reference-body" id="work-tutor" aria-labelledby="tutor-title"
                        data-desktop-hidden={reference !== "tutor"} data-mobile-hidden={view !== "tutor"}>
                        <div className="work-tutor-title">
                            <h2 id="tutor-title" ref={tutorHeading} tabIndex={-1}>AI tutor</h2>
                            <span>{hintCount} {hintCount === 1 ? "hint" : "hints"} viewed</span>
                        </div>
                        <div className="phase-field work-tutor-style">
                            <PracticeLevel value={focus} disabled={!!tutorBusy} onChange={level => {
                                setFocus(level);
                                setItems([]);
                                setHintBaseline(null);
                                setTutorError("");
                            }} />
                            {prerequisites(problem.title, focus) && <p className="phase-note">Uses {prerequisites(problem.title, focus)}</p>}
                            {lesson && <Link className="phase-back" to={`/learn/${lesson}`} state={{
                                workspace: {
                                    path: `/problems/${id}`,
                                    title: problem.title,
                                    state: { catalogSearch, practiceLevel: focus, resume: { language } },
                                },
                            }}>Learn {lessons[lesson].title.toLowerCase()}</Link>}
                        </div>
                        <div className="phase-actions">
                            <button type="button" onClick={() => handleGetHint()} disabled={!!tutorBusy || submitting} className="btn btn-primary">
                                {tutorBusy === "hint" ? "Thinking?" : hintCount ? "Next hint" : "Get a hint"}
                            </button>
                            {latestHint && <button type="button" onClick={() => handleGetHint(true)} disabled={!!tutorBusy || submitting || explained} className="btn">Explain this hint</button>}
                            <button type="button" onClick={handleExplainError} disabled={!!tutorBusy || !canExplain} className="btn">Explain error</button>
                            {result && <button type="button" onClick={() => handleSubmit()} disabled={submitting || !!tutorBusy} className="btn">Resubmit code</button>}
                            {canReveal && <button type="button" onClick={handleRevealSolution} disabled={!!tutorBusy} className="btn">Reveal solution</button>}
                        </div>
                        {!canExplain && <p className="phase-note">Error explanations are available after a failed submission.</p>}
                        {tutorError && <p role="alert" className="phase-feedback" data-tone="error">{tutorError}</p>}

                        <div className="work-tutor-log" aria-live="polite" aria-relevant="additions text">
                            {tutorBusy && <p className="phase-note">The tutor is preparing a response…</p>}
                            {items.map((item, index) => {
                                if (item.type === "hint") hintNumber += 1;
                                const label = item.type === "hint" ? `Hint ${hintNumber}` : item.type === "explanation" ? `Hint ${item.number} explained` : item.type === "error" ? "What went wrong" : "Full solution";
                                return (
                                    <article key={index} data-hint={item.type === "hint"}>
                                        <h3>{item.type === "hint" ? (
                                            <><span className="hint-index" aria-hidden="true">{String(hintNumber).padStart(2, "0")}</span><span>Hint<span className="sr-only"> {hintNumber}</span></span></>
                                        ) : label}</h3>
                                        <p className={item.type === "solution" ? "font-mono" : ""}>{item.text}</p>
                                        {item.type === "solution" && <p className="phase-note">Paste the AI-written code into the editor and submit it to check the result.</p>}
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                </div>

                <div className="work-main" data-mobile-hidden={view !== "code"}>
                    <section id="work-editor" className="phase-panel work-editor" aria-label="Code editor">
                        <div className="work-toolbar">
                            <label className="sr-only" htmlFor="language">Language</label>
                            <select id="language" value={language} onChange={handleLanguageChange} className="inp" disabled={submitting || !!tutorBusy}>
                                <option value="python">Python</option>
                                <option value="java">Java</option>
                                <option value="cpp">C++</option>
                            </select>
                            <button type="button" className="btn" disabled={submitting || !!tutorBusy} onClick={() => handleSubmit(true)}>Run sample</button>
                            <button type="button" onClick={() => handleSubmit()} disabled={submitting || !!tutorBusy} className="btn btn-primary">{submitting ? "Running tests…" : "Submit code"}</button>
                            {result && <a className="phase-back work-results-link" href="#results-title">View results <span aria-hidden="true">↓</span></a>}
                        </div>
                        <div className="work-editor-canvas">
                            <Editor
                                height="100%"
                                language={MONACO_LANG[language]}
                                value={code}
                                onChange={value => {
                                    const text = value ?? "";
                                    setCode(text);
                                    const key = draftKey(id, language);
                                    if (key) localStorage.setItem(key, text);
                                }}
                                beforeMount={defineLabThemes}
                                theme={theme === "light" ? "lab-light" : "lab-dark"}
                                loading={<p role="status" className="phase-empty">Starting editor…</p>}
                                options={{
                                    ariaLabel: "Solution code",
                                    automaticLayout: true,
                                    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                                    fontSize: 13,
                                    minimap: { enabled: false },
                                    padding: { top: 12, bottom: 12 },
                                    scrollBeyondLastLine: false,
                                }}
                            />
                        </div>
                    </section>

                    <section className="phase-panel work-results" aria-labelledby="results-title">
                        <h2 id="results-title" tabIndex={-1}>{submissionDraft?.sampleOnly ? "Sample results (ungraded)" : "Submission results"}</h2>
                        <div className="work-result-status" role="status">
                            {submitting && <p>Running your submission against the test cases…</p>}
                            {!submitting && !result && <p>Submit your code to see the verdict and test output here.</p>}
                            {result && <p className={result.verdict === "ACCEPTED" ? "text-mint" : "text-coral"}><strong>{verdictLabel(result.verdict)}</strong><span className="work-result-language">{LANGUAGE_LABELS[submissionDraft.language]}</span></p>}
                        </div>
                        {result?.output && <pre className="work-output">{result.output}</pre>}
                        {result?.beforeHint && <p role="status" className="phase-feedback">Before the hint: {result.beforeHint}. Revised attempt: {attemptSummary(result)}.</p>}
                        {canExplain && <button className="btn" type="button" disabled={!!tutorBusy} onClick={() => {
                            openTutor();
                            handleExplainError();
                            requestAnimationFrame(() => tutorHeading.current?.focus());
                        }}>Explain with AI tutor</button>}
                    </section>
                </div>
            </div>
        </main>
    );
}

export default function ProblemDetail() {
    const { id } = useParams();
    const { state } = useLocation();
    return <ProblemWorkspace key={id} id={id} catalogSearch={state?.catalogSearch || ""} initialLevel={state?.practiceLevel} resume={state?.resume} />;
}
