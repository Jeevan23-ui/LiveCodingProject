import { useEffect, useRef, useState } from "react";
import api from "../api/api";
import prepApi from "../api/prepApi";
import InterviewFeedback from "../components/InterviewFeedback";
import microphone from "../assets/interview-microphone.svg";
import "../practice.css";
import "../interview.css";

const BEHAVIORAL_QUESTIONS = [
    "Tell me about a time you faced a conflict while working on a team project.",
    "Describe a situation where you had to learn something completely new under a deadline.",
    "Tell me about a time you made a mistake. How did you handle it?",
    "Describe a project you're proud of and the challenges you overcame.",
    "Tell me about a time you had to convince someone to see things your way.",
    "Describe a situation where you had to prioritize multiple tasks with limited time.",
    "Tell me about a time you received critical feedback. How did you respond?",
    "Describe a time you took initiative without being asked.",
];

const STAGES = ["Resume setup", "Practice questions", "Review feedback"];

function TechnicalProgress({ stage, completed, total }) {
    return (
        <section className="phase-panel interview-progress" aria-label="Technical interview progress">
            <h2>Your round</h2>
            <ol>
                {STAGES.map((label, index) => (
                    <li key={label} aria-current={stage === index ? "step" : undefined} data-complete={index < stage}>
                        <span className="interview-step-number" aria-hidden="true">{index < stage ? "✓" : index + 1}</span>
                        <span>{label}{index < stage && <span className="sr-only"> (complete)</span>}</span>
                    </li>
                ))}
            </ol>
            {total > 0 && (
                <div className="interview-progress-count">
                    <p>{completed} of {total} answers reviewed</p>
                    <progress className="phase-progress" max={total} value={completed} aria-label="Answers reviewed" />
                </div>
            )}
        </section>
    );
}

function InterviewTimer() {
    const [started, setStarted] = useState(null);
    const [elapsed, setElapsed] = useState(0);

    useEffect(() => {
        if (started === null) return;
        const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
        return () => clearInterval(timer);
    }, [started]);

    const timed = Math.floor(elapsed / 60) + ":" + String(elapsed % 60).padStart(2, "0");
    return (
        <div className="interview-timer">
            <span aria-hidden="true">{timed}</span>
            <button type="button" className="btn" onClick={() => {
                setElapsed(0);
                setStarted(started === null ? Date.now() : null);
            }} aria-describedby="interview-time-label">
                {started !== null ? "Stop timer" : "Start practice timer"}
            </button>
            <span className="sr-only" id="interview-time-label">{started !== null ? `Elapsed time ${timed}` : "Timer stopped"}</span>
        </div>
    );
}

function recordReview(history, key, answer, result) {
    const attempt = { answer, result };
    return { ...history, [key]: { first: history[key]?.first || attempt, latest: attempt } };
}

function AnswerComparison({ review }) {
    if (!review || review.first.answer === review.latest.answer) return null;
    return (
        <section className="phase-panel interview-feedback" aria-label="Compare answers">
            <h2>Compare answers</h2>
            <h3>First answer</h3><p className="interview-feedback-text">{review.first.answer}</p>
            <p>{review.first.result.improvements || review.first.result.feedback}</p>
            <h3>Revised answer</h3><p className="interview-feedback-text">{review.latest.answer}</p>
            {review.latest.result.overall != null && <p>First score {review.first.result.overall}/10 · Revised score {review.latest.result.overall}/10</p>}
        </section>
    );
}

function Prep() {
    const key = "prep-session:" + (localStorage.getItem("practiceAccount") || localStorage.getItem("token")?.slice(-20));
    const [saved] = useState(() => {
        try { return JSON.parse(sessionStorage.getItem(key)) || {}; }
        catch { return {}; }
    });
    const [mode, setMode] = useState(saved.mode === "behavioral" ? "behavioral" : "technical");
    const [answers, setAnswers] = useState(saved.answers || {});
    const [completed, setCompleted] = useState(saved.completed || []);
    const [profileResume, setProfileResume] = useState(null);
    const [resumeTask, setResumeTask] = useState("");
    const [resumeStatus, setResumeStatus] = useState(null);

    const [questions, setQuestions] = useState(saved.questions || []);
    const [excerpts, setExcerpts] = useState(saved.excerpts || []);
    const [technicalReviews, setTechnicalReviews] = useState(saved.technicalReviews || {});
    const [selectedIndex, setSelectedIndex] = useState(() => {
        if (!saved.questions?.length) return null;
        return Number.isInteger(saved.selectedIndex) && saved.selectedIndex >= 0 && saved.selectedIndex < saved.questions.length
            ? saved.selectedIndex
            : 0;
    });
    const [answer, setAnswer] = useState(saved.answer || "");
    const [genLoading, setGenLoading] = useState(false);
    const [genError, setGenError] = useState("");
    const [evalLoading, setEvalLoading] = useState(false);
    const technicalReview = technicalReviews[selectedIndex];
    const evalResult = technicalReview?.latest.result;
    const [evalError, setEvalError] = useState("");
    const questionHeading = useRef(null);

    const [selectedQuestion, setSelectedQuestion] = useState(saved.selectedQuestion || BEHAVIORAL_QUESTIONS[0]);
    const [behavioralDrafts, setBehavioralDrafts] = useState(saved.behavioralDrafts || {});
    const [behavioralReviews, setBehavioralReviews] = useState(saved.behavioralReviews || {});
    const behAnswer = behavioralDrafts[selectedQuestion] || "";
    const behavioralReview = behavioralReviews[selectedQuestion];
    const feedback = behavioralReview?.latest.result.feedback;
    const [feedbackLoading, setFeedbackLoading] = useState(false);
    const [feedbackError, setFeedbackError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        api.get("/resume/mine", { signal: controller.signal }).then(({ data }) => setProfileResume(data)).catch(() => {});
        return () => controller.abort();
    }, []);

    useEffect(() => {
        sessionStorage.setItem(key, JSON.stringify({ mode, questions, selectedIndex, answer, answers, completed,
            excerpts, technicalReviews, selectedQuestion, behavioralDrafts, behavioralReviews }));
    }, [key, mode, questions, selectedIndex, answer, answers, completed, excerpts, technicalReviews,
        selectedQuestion, behavioralDrafts, behavioralReviews]);

    const technicalBusy = Boolean(resumeTask || genLoading || evalLoading);

    function resetRound(nextQuestions, nextExcerpts = []) {
        setQuestions(nextQuestions);
        setExcerpts(nextExcerpts);
        setTechnicalReviews({});
        setSelectedIndex(nextQuestions.length ? 0 : null);
        setAnswers({});
        setAnswer("");
        setCompleted([]);
        setEvalError("");
    }

    async function updateResume(action, file) {
        if (technicalBusy || (action === "upload" && !file)) return;
        setResumeTask(action);
        setResumeStatus(null);
        try {
            if (action === "clear") {
                await prepApi.delete("/indexed-resume");
                setResumeStatus({ message: "Resume removed from interview practice." });
            } else {
                let resume = file;
                if (action === "profile") {
                    const { data } = await api.get("/resume/download", { responseType: "blob" });
                    resume = new File([data], profileResume.fileName, { type: "application/pdf" });
                }
                const formData = new FormData();
                formData.append("file", resume);
                await prepApi.post("/ingest-resume", formData, { headers: { "Content-Type": "multipart/form-data" } });
                setResumeStatus({ message: `${resume.name} is ready for practice.` });
            }
            resetRound([]);
            setGenError("");
        } catch (error) {
            const fallback = { clear: "Could not remove the practice resume.", profile: "Could not use the profile resume.", upload: "Could not read the PDF." };
            setResumeStatus({ error: true, message: error.response?.data?.detail || `${fallback[action]} Try again.` });
        } finally {
            setResumeTask("");
        }
    }

    function focusQuestion() {
        requestAnimationFrame(() => questionHeading.current?.focus());
    }

    async function handleGenerateQuestions() {
        if (technicalBusy) return;
        setGenLoading(true);
        setGenError("");
        try {
            const { data } = await prepApi.post("/generate-questions");
            if (data.error || !data.questions?.length) {
                setGenError(data.error || "No questions were generated. Try again.");
            } else {
                resetRound(data.questions, data.excerpts);
                focusQuestion();
            }
        } catch (error) {
            setGenError(error.response?.data?.detail || "Could not generate questions. Try again.");
        } finally {
            setGenLoading(false);
        }
    }

    function handleSelectQuestion(index) {
        if (index === selectedIndex || technicalBusy) return;
        setAnswers(previous => ({ ...previous, [selectedIndex]: answer }));
        setSelectedIndex(index);
        setAnswer(answers[index] || "");
        setEvalError("");
        focusQuestion();
    }

    async function handleEvaluate() {
        if (!answer.trim() || selectedIndex === null || technicalBusy) return;
        setEvalLoading(true);
        setEvalError("");
        try {
            const { data } = await prepApi.post("/evaluate-answer", { question: questions[selectedIndex], answer, excerpt: excerpts[selectedIndex] });
            if (data.fallback) {
                setEvalError(data.message);
            } else {
                setTechnicalReviews(history => recordReview(history, selectedIndex, answer.trim(), data));
                setCompleted(previous => [...new Set([...previous, selectedIndex])]);
            }
        } catch (error) {
            setEvalError(error.response?.data?.detail || "Could not score your answer. Try again.");
        } finally {
            setEvalLoading(false);
        }
    }

    async function handleGetFeedback() {
        if (!behAnswer.trim() || feedbackLoading) return;
        setFeedbackLoading(true);
        setFeedbackError("");
        try {
            const { data } = await prepApi.post("/behavioral-feedback", { question: selectedQuestion, answer: behAnswer });
            setBehavioralReviews(history => recordReview(history, selectedQuestion, behAnswer.trim(), data));
        } catch (error) {
            setFeedbackError(error.response?.data?.detail || "Could not get feedback. Try again.");
        } finally {
            setFeedbackLoading(false);
        }
    }

    const inRound = selectedIndex !== null && questions.length > 0;
    const activeAnswer = mode === "technical" ? answer : behAnswer;
    const wordCount = activeAnswer.trim().split(/\s+/).filter(Boolean).length;
    const resumeControls = (
        <div className="interview-resume-controls">
            <p>Generating questions sends the text of your practice resume to Groq. Answer reviews send your response and relevant excerpts.</p>
            <div className="phase-actions">
                <label className="btn resume-upload" data-disabled={technicalBusy}>
                    {resumeTask === "upload" ? "Reading PDF…" : "Upload resume PDF"}
                    <input type="file" accept=".pdf" disabled={technicalBusy} className="sr-only" onChange={event => {
                        const file = event.target.files[0];
                        event.target.value = "";
                        updateResume("upload", file);
                    }} />
                </label>
                {profileResume && (
                    <button className="btn" type="button" disabled={technicalBusy} onClick={() => updateResume("profile")}>
                        {resumeTask === "profile" ? "Reading profile PDF…" : "Use profile resume"}
                    </button>
                )}
            </div>
            {profileResume && <p className="phase-note interview-resume-file">Profile PDF: {profileResume.fileName}</p>}
            {resumeStatus && <p className="phase-feedback" data-tone={resumeStatus.error ? "error" : "success"} role={resumeStatus.error ? "alert" : "status"}>{resumeStatus.message}</p>}
        </div>
    );
    const clearResume = (
        <button className="phase-text-button" type="button" disabled={technicalBusy} onClick={() => updateResume("clear")}>
            {resumeTask === "clear" ? "Clearing…" : "Clear practice resume"}
        </button>
    );

    return (
        <main className="phase-page interview-page">
            <header className="phase-heading interview-heading">
                <div><h1>Interview Studio</h1><p>Rehearse placement interviews and get feedback on your answers.</p></div>
                <img className="section-heading-art" src={microphone} alt="" />
                <InterviewTimer />
            </header>

            <div className="interview-modes phase-switch" role="group" aria-label="Interview mode">
                <button type="button" aria-pressed={mode === "technical"} onClick={() => setMode("technical")}>
                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-14-2 18" /></svg>
                    Technical
                </button>
                <button type="button" aria-pressed={mode === "behavioral"} onClick={() => setMode("behavioral")}>
                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 14a3 3 0 0 1-3 3H9l-5 4V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3zM8 9h8m-8 4h5" /></svg>
                    Behavioral
                </button>
            </div>

            {mode === "technical" ? (
                <div className="interview-layout" data-stage={inRound ? "round" : "setup"}>
                    <aside className="interview-rail" aria-label="Technical round navigation">
                        <TechnicalProgress stage={evalResult ? 2 : inRound ? 1 : 0} completed={completed.length} total={questions.length} />
                        {inRound && (
                            <section className="phase-panel interview-questions" aria-labelledby="interview-questions-title">
                                <h2 id="interview-questions-title">Questions</h2>
                                <ol>
                                    {questions.map((question, index) => (
                                        <li key={index}>
                                            <button type="button" aria-current={selectedIndex === index ? "step" : undefined} data-reviewed={completed.includes(index)} disabled={technicalBusy} onClick={() => handleSelectQuestion(index)}>
                                                <span><span className="interview-question-prefix">Question </span>{index + 1}</span>
                                                {completed.includes(index) && <span className="interview-reviewed">Reviewed</span>}
                                            </button>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        )}
                    </aside>
                    <div className="interview-body">
                        {!inRound ? (
                            <section className="phase-panel interview-setup" aria-labelledby="interview-setup-title">
                                <div className="interview-setup-intro">
                                    <h2 id="interview-setup-title">Prepare with your resume</h2>
                                    <p>Add a PDF to get questions about your projects, skills, and experience.</p>
                                    {resumeControls}
                                </div>
                                <div className="interview-generate">
                                    <p>Already added a resume? You can use it again.</p>
                                    <button type="button" className="btn btn-primary" disabled={technicalBusy} onClick={handleGenerateQuestions}>
                                        {genLoading ? "Generating questions…" : "Generate questions"}
                                    </button>
                                    {genError && <p role="alert" className="phase-feedback" data-tone="error">{genError}</p>}
                                </div>
                                <details className="work-disclosure interview-settings interview-setup-settings">
                                    <summary>Manage practice resume</summary>
                                    <p>Clearing the practice resume keeps your profile PDF.</p>
                                    {clearResume}
                                </details>
                            </section>
                        ) : (
                            <>
                                <section className="phase-panel interview-answer" aria-labelledby="technical-question">
                                    <div className="interview-prompt" key={selectedIndex}>
                                        <p>Question {selectedIndex + 1} of {questions.length}</p>
                                        <h2 id="technical-question" ref={questionHeading} tabIndex={-1}>{questions[selectedIndex]}</h2>
                                        {excerpts[selectedIndex] ? <><h3>From your resume</h3><blockquote>{excerpts[selectedIndex]}</blockquote></>
                                            : <p>No source excerpt was saved for this question.</p>}
                                    </div>
                                    <div className="interview-compose">
                                        <label className="phase-field" htmlFor="resume-answer">Your answer</label>
                                        <textarea id="resume-answer" className="inp" value={answer} disabled={technicalBusy} rows={7} maxLength={4000}
                                            onChange={event => setAnswer(event.target.value)} placeholder="Explain your reasoning using a specific example." />
                                        <div className="interview-answer-actions">
                                            <button type="button" className="btn btn-primary" disabled={technicalBusy || !answer.trim() || answer.trim() === technicalReview?.latest.answer} onClick={handleEvaluate}>
                                                {evalLoading ? "Scoring answer…" : evalResult ? "Evaluate revision" : "Evaluate answer"}
                                            </button>
                                            <span>{wordCount} words</span>
                                            {evalResult && <a className="phase-back" href="#evaluation-title">View feedback</a>}
                                        </div>
                                        {evalError && <p role="alert" className="phase-feedback" data-tone="error">{evalError}</p>}
                                        <p className="sr-only" role="status">{evalLoading ? "Evaluating your answer" : evalResult ? `Feedback ready. Score: ${evalResult.overall} out of 10.` : ""}</p>
                                    </div>
                                    <div className="interview-pagination">
                                        <button type="button" className="btn" disabled={technicalBusy || selectedIndex <= 0} onClick={() => handleSelectQuestion(selectedIndex - 1)}>Previous</button>
                                        <button type="button" className="btn" disabled={technicalBusy || selectedIndex >= questions.length - 1} onClick={() => handleSelectQuestion(selectedIndex + 1)}>Next question</button>
                                    </div>
                                </section>
                                {evalResult && <InterviewFeedback result={evalResult} />}
                                <AnswerComparison review={technicalReview} />
                                {completed.length === questions.length && <p role="status" className="phase-feedback" data-tone="success">Round complete. You reviewed every answer.</p>}
                                <details className="phase-panel work-disclosure interview-settings">
                                    <summary>Resume and question settings</summary>
                                    <p>Clearing the practice resume keeps your profile PDF. Generating new questions replaces this round and its drafts.</p>
                                    {resumeControls}
                                    {clearResume}
                                    <button type="button" className="btn" disabled={technicalBusy} onClick={handleGenerateQuestions}>{genLoading ? "Generating questions…" : "Generate new questions"}</button>
                                    {genError && <p className="phase-feedback" data-tone="error" role="alert">{genError}</p>}
                                </details>
                                {resumeStatus && !resumeStatus.error && <p className="sr-only" role="status">{resumeStatus.message}</p>}
                            </>
                        )}
                    </div>
                </div>
            ) : (
                <div className="interview-layout interview-behavioral">
                    <aside className="phase-panel interview-method" aria-labelledby="star-title">
                        <h2 id="star-title">Structure your answer</h2>
                        <p>Use STAR to make your example easy to follow.</p>
                        <dl>
                            {[
                                ["Situation", "Set the scene."],
                                ["Task", "Explain your responsibility."],
                                ["Action", "Describe what you did."],
                                ["Result", "Show what changed or what you learned."],
                            ].map(([term, description]) => (
                                <div key={term}><dt>{term}</dt><dd>{description}</dd></div>
                            ))}
                        </dl>
                    </aside>
                    <div className="interview-body">
                        <section className="phase-panel interview-answer" aria-labelledby="behavioral-title">
                            <div className="interview-prompt">
                                <p>Behavioral practice</p>
                                <h2 id="behavioral-title">{selectedQuestion}</h2>
                            </div>
                            <div className="interview-compose">
                                <label className="phase-field" htmlFor="beh-question">Choose a prompt</label>
                                <select id="beh-question" className="inp interview-prompt-select" value={selectedQuestion} disabled={feedbackLoading}
                                    onChange={event => {
                                        setSelectedQuestion(event.target.value);
                                        setFeedbackError("");
                                    }}>
                                    {BEHAVIORAL_QUESTIONS.map((question, index) => <option key={question} value={question}>{index + 1}. {question}</option>)}
                                </select>
                                <label className="phase-field" htmlFor="beh-answer">Your answer</label>
                                <textarea id="beh-answer" className="inp" rows={6} value={behAnswer} disabled={feedbackLoading}
                                    onChange={event => setBehavioralDrafts({ ...behavioralDrafts, [selectedQuestion]: event.target.value })} placeholder="Describe one specific example from your experience." />
                                <div className="interview-answer-actions">
                                    <button type="button" className="btn btn-primary" disabled={feedbackLoading || !behAnswer.trim() || behAnswer.trim() === behavioralReview?.latest.answer} onClick={handleGetFeedback}>
                                        {feedbackLoading ? "Preparing feedback…" : feedback ? "Review revision" : "Get feedback"}
                                    </button>
                                    <span>{wordCount} words</span>
                                    {feedback && <a className="phase-back" href="#behavioral-feedback-title">View feedback</a>}
                                </div>
                                {feedbackError && <p role="alert" className="phase-feedback" data-tone="error">{feedbackError}</p>}
                                <p className="sr-only" role="status">{feedbackLoading ? "Preparing feedback on your answer" : feedback ? "Feedback ready." : ""}</p>
                            </div>
                        </section>
                        {feedback && <section className="phase-panel interview-feedback" aria-labelledby="behavioral-feedback-title">
                            <h2 id="behavioral-feedback-title" tabIndex={-1}>Behavioral feedback</h2>
                            <p className="interview-feedback-text">{feedback}</p>
                        </section>}
                        <AnswerComparison review={behavioralReview} />
                    </div>
                </div>
            )}
        </main>
    );
}

export default Prep;
