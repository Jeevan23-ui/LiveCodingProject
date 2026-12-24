import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import api from "../api/api";
import interviewApi from "../api/interviewApi";
import { Difficulty, topicLabel } from "../components/PracticeMeta";
import dashboardStudy from "../assets/dashboard-study.webp";
import { published, studyPlan } from "../learn/curriculum";
import { loadProgress } from "../learn/progress";
import useResource from "../learn/useResource";
import "../practice.css";
import "../dashboard.css";

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" });
const LANGUAGE_LABELS = { python: "Python", java: "Java", cpp: "C++" };

function dateLabel(value) {
    const date = new Date(value);
    return value && !Number.isNaN(date.getTime()) ? DATE_FORMAT.format(date) : "";
}

function useDashboardResource(client, path) {
    const [result, setResult] = useState({ status: "loading" });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!path) return;
        const controller = new AbortController();
        client.get(path, { signal: controller.signal })
            .then(({ data }) => setResult({ status: "ready", data }))
            .catch(() => {
                if (!controller.signal.aborted) setResult({ status: "error" });
            });
        return () => controller.abort();
    }, [attempt, client, path]);

    function retry() {
        setResult({ status: "loading" });
        setAttempt(previous => previous + 1);
    }

    return { ...result, retry, setData: data => setResult({ status: "ready", data }) };
}

function DashboardState({ resource, loading, failure }) {
    if (resource.status === "loading") return <p className="dashboard-state phase-note" role="status">{loading}</p>;
    return (
        <div className="dashboard-state">
            <p role="alert" className="phase-feedback" data-tone="error">{failure}</p>
            <button type="button" className="btn" onClick={resource.retry}>Try again</button>
        </div>
    );
}

function ResumePanel({ resource }) {
    const resume = resource.data;
    const [action, setAction] = useState("");
    const [notice, setNotice] = useState(null);
    const [confirmRemove, setConfirmRemove] = useState(false);
    const resumeAction = useRef(null);
    const removeAction = useRef(null);
    const confirmAction = useRef(null);

    async function upload(file) {
        if (!file || action) return;
        if (file.size > 20 * 1024 * 1024) {
            setNotice({ tone: "error", message: "The PDF must be 20 MB or smaller." });
            return;
        }
        setAction("upload");
        setNotice(null);
        const formData = new FormData();
        formData.append("file", file);
        try {
            const { data } = await api.post("/resume/upload", formData);
            resource.setData(data);
            setNotice({ tone: "success", message: "Resume saved to your profile." });
        } catch (error) {
            const message = error.response?.data;
            setNotice({ tone: "error", message: typeof message === "string" && message.trim() ? message : "Could not upload the PDF. Try again." });
        } finally {
            setAction("");
        }
    }

    async function download() {
        setAction("download");
        setNotice(null);
        try {
            const { data } = await api.get("/resume/download", { responseType: "blob" });
            const url = URL.createObjectURL(data);
            const link = document.createElement("a");
            link.href = url;
            link.download = resume.fileName;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            setNotice({ tone: "error", message: "Could not download the PDF. Try again." });
        } finally {
            setAction("");
        }
    }

    async function remove() {
        setAction("remove");
        setNotice(null);
        try {
            await api.delete("/resume/mine");
            resource.setData(null);
            setConfirmRemove(false);
            setNotice({ tone: "success", message: "Resume removed from your profile." });
            requestAnimationFrame(() => resumeAction.current?.focus());
        } catch {
            setNotice({ tone: "error", message: "Could not remove the PDF. Try again." });
        } finally {
            setAction("");
        }
    }

    return (
        <section className="phase-panel dashboard-utility" aria-labelledby="dashboard-resume-title">
            <h2 id="dashboard-resume-title">Profile resume</h2>
            <p className="phase-note">Save a PDF to reuse in Interview Studio.</p>
            {resource.status !== "ready" ? (
                <DashboardState resource={resource} loading="Loading your resume…" failure="Could not load your profile resume." />
            ) : (
                <>
                    {resume ? (
                        <div className="dashboard-resume-file">
                            <span className="logo" aria-hidden="true">PDF</span>
                            <div>
                                <p>{resume.fileName}</p>
                                {dateLabel(resume.uploadedAt) && <time dateTime={resume.uploadedAt}>Uploaded {dateLabel(resume.uploadedAt)}</time>}
                            </div>
                        </div>
                    ) : <p className="dashboard-resume-empty">No PDF attached yet.</p>}
                    <div className="phase-actions">
                        <label className="btn dashboard-upload" data-disabled={!!action || confirmRemove}>
                            {action === "upload" ? "Uploading…" : resume ? "Replace PDF" : "Upload PDF"}
                            <input type="file" accept=".pdf" className="sr-only" ref={resumeAction} disabled={!!action || confirmRemove}
                                onChange={event => {
                                    const file = event.target.files[0];
                                    event.target.value = "";
                                    upload(file);
                                }} />
                        </label>
                        {resume && <button type="button" className="btn" disabled={!!action || confirmRemove} onClick={download}>{action === "download" ? "Downloading…" : "Download"}</button>}
                        {resume && !confirmRemove && (
                            <button type="button" ref={removeAction} className="phase-text-button" disabled={!!action} onClick={() => {
                                setConfirmRemove(true);
                                setNotice(null);
                                requestAnimationFrame(() => confirmAction.current?.focus());
                            }}>Remove PDF</button>
                        )}
                    </div>
                    {confirmRemove && (
                        <div className="dashboard-confirm" role="group" aria-label="Confirm profile resume removal">
                            <p>Remove the PDF attached to your profile?</p>
                            <div className="phase-actions">
                                <button type="button" ref={confirmAction} className="btn dashboard-danger" disabled={!!action} onClick={remove}>{action === "remove" ? "Removing…" : "Confirm removal"}</button>
                                <button type="button" className="btn" disabled={!!action} onClick={() => {
                                    setConfirmRemove(false);
                                    setNotice(null);
                                    requestAnimationFrame(() => removeAction.current?.focus());
                                }}>Cancel</button>
                            </div>
                        </div>
                    )}
                    {notice && <p role={notice.tone === "error" ? "alert" : "status"} className="phase-feedback" data-tone={notice.tone}>{notice.message}</p>}
                </>
            )}
        </section>
    );
}

function RecentPractice({ historyResource, submissions, titles, catalogReady }) {
    const [showHistory, setShowHistory] = useState(false);
    const rows = showHistory ? submissions : submissions.slice(0, 5);
    return (
        <section className="phase-panel dashboard-activity" aria-labelledby="dashboard-activity-title">
            <header className="dashboard-section-heading">
                <h2 id="dashboard-activity-title">Recent practice</h2>
                <p>Your latest coding submissions and their verdicts.</p>
            </header>
            {historyResource.status !== "ready" ? (
                <DashboardState resource={historyResource} loading="Loading submissions…" failure="Could not load your submission history." />
            ) : !rows.length ? (
                <div className="dashboard-state">
                    <p className="phase-note">Your first submission will appear here.</p>
                    <Link className="phase-back" to="/problems">Browse practice problems →</Link>
                </div>
            ) : (
                <>
                    <table className="dashboard-history" id="dashboard-history">
                        <caption className="sr-only">Coding submission history</caption>
                        <thead><tr><th scope="col">Problem</th><th scope="col">Verdict</th><th scope="col">Submitted</th></tr></thead>
                        <tbody>
                            {rows.map(submission => {
                                const title = titles.get(String(submission.problemId)) || `Problem #${submission.problemId}`;
                                const verdict = (submission.verdict || "Unknown").toLowerCase().replaceAll("_", " ");
                                const date = dateLabel(submission.submittedAt);
                                return (
                                    <tr key={submission.id}>
                                        <th scope="row">
                                            {catalogReady && !titles.has(String(submission.problemId)) ? <span>{title}</span> : <Link to={`/problems/${submission.problemId}`}>{title}</Link>}
                                            <span className="dashboard-history-language">{LANGUAGE_LABELS[submission.language] || submission.language}</span>
                                            {date && <time dateTime={submission.submittedAt} className="dashboard-inline-date">{date}</time>}
                                        </th>
                                        <td><span className="dashboard-verdict" data-accepted={submission.verdict === "ACCEPTED"}>{verdict}</span></td>
                                        <td>{date ? <time dateTime={submission.submittedAt}>{date}</time> : "—"}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {submissions.length > 5 && (
                        <div className="dashboard-history-footer">
                            <button className="phase-text-button" type="button" aria-expanded={showHistory} aria-controls="dashboard-history" onClick={() => setShowHistory(!showHistory)}>
                                {showHistory ? "Show recent submissions" : `Show all ${submissions.length} submissions`}
                            </button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

function TopicProgress({ resource, topics }) {
    return (
        <section className="phase-panel dashboard-topics" aria-labelledby="dashboard-topics-title">
            <header className="dashboard-section-heading">
                <h2 id="dashboard-topics-title">Topic pass rates</h2>
                <p>Accepted submissions out of all attempts, lowest rate first.</p>
            </header>
            {resource.status !== "ready" ? (
                <DashboardState resource={resource} loading="Loading topic pass rates…" failure="Could not load topic pass rates." />
            ) : !topics.length ? (
                <p className="dashboard-state phase-note">Submit a solution to see how you’re doing by topic.</p>
            ) : (
                <ul className="dashboard-topic-list">
                    {topics.map(item => (
                        <li key={item.topic}>
                            <div>
                                <Link className="dashboard-topic-link" to={`/problems?topic=${encodeURIComponent(item.topic)}`}>{topicLabel(item.topic)}</Link>
                                <span className="dashboard-topic-count">{item.passed} of {item.attempts} accepted</span>
                            </div>
                            <progress className="phase-progress" max={item.attempts} value={item.passed} aria-label={`${topicLabel(item.topic)} accepted submissions`} />
                            <span className="dashboard-topic-rate">{item.rate}%</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function LearningProgress() {
    const resource = useResource(loadProgress);
    const plan = resource.status === "ready" ? studyPlan(resource.data) : null;
    const inProgress = plan && published.filter(lesson => plan.byId.has(lesson.id)).length - plan.completed;
    return (
        <section className="phase-panel dashboard-utility dashboard-learning" aria-labelledby="dashboard-learning-title">
            <h2 id="dashboard-learning-title">My learning progress</h2>
            {plan ? <>
                <p><strong>{plan.completed} of {published.length}</strong> lessons completed · {inProgress} in progress</p>
                <progress className="phase-progress" value={plan.completed} max={published.length} aria-label="Lessons completed" />
                <Link className="phase-back" to={`/learn/${plan.next.id}`}>
                    {plan.current ? "Continue" : plan.completed === published.length ? "Review" : "Start"} {plan.next.title}
                </Link>
            </> : <DashboardState resource={resource} loading="Loading lesson progress…" failure="Could not load lesson progress." />}
        </section>
    );
}

function DashboardSearch() {
    const navigate = useNavigate();

    function search(event) {
        event.preventDefault();
        const query = String(new FormData(event.currentTarget).get("q") || "").trim();
        navigate(query ? `/problems?${new URLSearchParams({ q: query })}` : "/problems");
    }

    return (
        <form role="search" aria-label="Practice catalog" className="dashboard-search" onSubmit={search}>
            <label htmlFor="dashboard-search" className="sr-only">Search practice problems</label>
            <input id="dashboard-search" name="q" type="search" className="inp" placeholder="Search by title or topic" />
            <button type="submit" className="btn" aria-label="Search">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4 4" /></svg>
            </button>
        </form>
    );
}

export default function StudentDashboard() {
    const { profileState, retryProfile } = useOutletContext();
    const profile = profileState.profile;
    const historyResource = useDashboardResource(interviewApi, profile?.email ? `/submissions/user/${encodeURIComponent(profile.email)}` : null);
    const catalog = useDashboardResource(interviewApi, profile?.email ? "/problems" : null);
    const analytics = useDashboardResource(interviewApi, profile?.email ? "/submissions/analytics" : null);
    const resume = useDashboardResource(api, profile?.email ? "/resume/mine" : null);

    if (profileState.status !== "ready") {
        return (
            <main className="phase-page dashboard-page">
                <header className="phase-heading"><h1>Dashboard</h1></header>
                <div className="phase-panel phase-empty">
                    {profileState.status === "loading" ? <p role="status">Loading your dashboard…</p> : (
                        <>
                            <p role="alert">{profileState.unauthorized ? "Your session could not be verified. Sign in again." : "Could not load your profile."}</p>
                            {profileState.unauthorized ? <Link className="btn" to="/login">Go to sign-in</Link> : <button type="button" className="btn" onClick={retryProfile}>Try again</button>}
                        </>
                    )}
                </div>
            </main>
        );
    }

    const submissions = (historyResource.data || []).slice().sort((a, b) => b.id - a.id);
    const titles = new Map((catalog.data || []).map(problem => [String(problem.id), problem.title]));
    const accepted = submissions.filter(submission => submission.verdict === "ACCEPTED");
    const solvedIds = new Set(accepted.map(submission => String(submission.problemId)));
    const topics = (analytics.data || []).filter(item => item.topic && item.attempts > 0)
        .map(item => ({ ...item, rate: Math.round(100 * item.passed / item.attempts) }))
        .sort((a, b) => a.passed / a.attempts - b.passed / b.attempts || b.attempts - a.attempts || a.topic.localeCompare(b.topic));
    const weakest = topics[0];
    const targeted = weakest && weakest.passed < weakest.attempts;
    const practiceLink = targeted ? `/problems?topic=${encodeURIComponent(weakest.topic)}` : "/problems";
    const unsolved = historyResource.status === "ready" && catalog.status === "ready"
        ? catalog.data.filter(problem => !solvedIds.has(String(problem.id)))
        : [];
    const suggested = (targeted && unsolved.find(problem => problem.topic === weakest.topic)) || unsolved[0];
    const acceptanceRate = submissions.length ? Math.round(100 * accepted.length / submissions.length) : null;

    return (
        <main className="phase-page dashboard-page">
            <header className="phase-heading dashboard-heading">
                <div>
                    <h1>Welcome back, <span>{profile.name}</span></h1>
                    <p>Pick up with a coding problem or rehearse your next interview.</p>
                </div>
                <img className="dashboard-study" src={dashboardStudy} alt="" width="480" height="320" />
                <DashboardSearch />
            </header>

            <div className="dashboard-layout">
                <div className="dashboard-stack">
                    <section className="phase-panel dashboard-next" aria-labelledby="next-practice-title">
                        <h2 id="next-practice-title">Next practice</h2>
                        {suggested ? (
                            <>
                                <h3>{suggested.title}</h3>
                                <p className="dashboard-next-meta"><span>{topicLabel(suggested.topic)}</span><Difficulty value={suggested.difficulty} /></p>
                                {suggested.description && <p className="dashboard-next-description">{suggested.description}</p>}
                            </>
                        ) : (
                            <p>Open the practice catalog to choose a problem.</p>
                        )}
                        <div className="dashboard-next-actions">
                            <Link className="btn btn-primary" to={suggested ? `/problems/${suggested.id}` : practiceLink}>
                                {suggested ? "Start practice" : "Browse practice problems"} <span aria-hidden="true">→</span>
                            </Link>
                            {targeted && suggested && <Link className="phase-back" to={practiceLink}>Practice {topicLabel(weakest.topic)}</Link>}
                        </div>
                    </section>
                    {historyResource.status === "ready" && (
                        <section className="phase-panel dashboard-metrics" aria-label="Submission totals">
                            <h2>Progress overview</h2>
                            <dl>
                                <div><dt>Problems solved</dt><dd>{solvedIds.size}</dd></div>
                                <div><dt>Submissions</dt><dd>{submissions.length}</dd></div>
                                <div><dt>Acceptance rate</dt><dd>{acceptanceRate === null ? "—" : `${acceptanceRate}%`}</dd></div>
                            </dl>
                        </section>
                    )}
                    <RecentPractice historyResource={historyResource} submissions={submissions} titles={titles} catalogReady={catalog.status === "ready"} />
                </div>
                <aside className="dashboard-stack dashboard-rail" aria-label="Placement preparation">
                    <LearningProgress />
                    <TopicProgress resource={analytics} topics={topics} />
                    <section className="phase-panel dashboard-utility dashboard-interview" aria-labelledby="dashboard-interview-title">
                        <h2 id="dashboard-interview-title">Interview Studio</h2>
                        <p>Use your resume to rehearse technical questions, or practice a behavioral answer.</p>
                        <Link to="/prep" className="btn">Open Interview Studio <span aria-hidden="true">→</span></Link>
                    </section>
                    <ResumePanel resource={resume} />
                </aside>
            </div>
        </main>
    );
}
