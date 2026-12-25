import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import interviewApi from "../api/interviewApi";
import ProblemEditor from "../components/ProblemEditor";
import "../practice.css";
import "../admin.css";

function ModerationCase({ testCase, busy, onDecision }) {
    const [decision, setDecision] = useState("");
    const [error, setError] = useState("");
    const confirmButton = useRef(null);
    const contentRef = useRef(null);

    function choose(action) {
        setDecision(action);
        setError("");
        requestAnimationFrame(() => confirmButton.current?.focus());
    }

    async function confirm() {
        setError("");
        try {
            await onDecision(testCase, decision);
        } catch {
            setError("Could not record the decision. The test case is still in the queue.");
            requestAnimationFrame(() => confirmButton.current?.focus());
        }
    }

    return (
        <li>
            <details className="admin-case" name="admin-review-queue">
                <summary>
                    <span className="admin-case-title">{testCase.problemTitle}</span>
                    <span className="admin-case-submitter">{testCase.submittedBy}</span>
                    <span className="admin-case-review">Review<span aria-hidden="true"> ›</span></span>
                </summary>
                <div className="admin-case-content" ref={contentRef}>
                    <a href={`/problems/${testCase.problemId}`} className="phase-back" target="_blank" rel="noreferrer">Open problem <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
                    <div className="admin-case-data work-example">
                        <div><p>Input</p><pre>{testCase.input}</pre></div>
                        <div><p>Expected output</p><pre>{testCase.expectedOutput}</pre></div>
                    </div>
                    {!decision ? (
                        <div className="phase-actions">
                            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => choose("approve")}>Approve</button>
                            <button type="button" className="btn admin-reject" disabled={busy} onClick={() => choose("reject")}>Reject</button>
                        </div>
                    ) : (
                        <div className="admin-confirm" role="group" aria-label="Confirm moderation decision">
                            <p>{decision === "approve" ? "Approve this test case and include it in grading?" : "Reject this test case? It will be excluded from grading."}</p>
                            <div className="phase-actions">
                                <button ref={confirmButton} type="button" className={decision === "approve" ? "btn btn-primary" : "btn admin-reject"} disabled={busy} onClick={confirm}>
                                    {busy ? "Saving decision…" : decision === "approve" ? "Confirm approval" : "Confirm rejection"}
                                </button>
                                <button type="button" className="btn" disabled={busy} onClick={() => {
                                    const selector = decision === "approve" ? ".btn-primary" : ".admin-reject";
                                    setDecision("");
                                    setError("");
                                    requestAnimationFrame(() => contentRef.current?.querySelector(selector)?.focus());
                                }}>Cancel</button>
                            </div>
                        </div>
                    )}
                    {error && <p className="phase-feedback" data-tone="error" role="alert">{error}</p>}
                </div>
            </details>
        </li>
    );
}

function ModerationQueue({ active }) {
    const [queue, setQueue] = useState({ status: "loading", pending: [] });
    const [attempt, setAttempt] = useState(0);
    const [query, setQuery] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const queueTitle = useRef(null);

    useEffect(() => {
        if (!active) return;
        const controller = new AbortController();
        setQueue({ status: "loading", pending: [] });
        interviewApi.get("/admin/testcases/pending", { signal: controller.signal })
            .then(({ data }) => {
                if (!controller.signal.aborted) setQueue({ status: "ready", pending: data });
            })
            .catch(() => {
                if (!controller.signal.aborted) setQueue({ status: "error", pending: [] });
            });
        return () => controller.abort();
    }, [active, attempt]);

    async function decide(testCase, decision) {
        if (busy) return;
        setBusy(true);
        setNotice("");
        try {
            await interviewApi.put(`/admin/testcases/${testCase.id}/${decision}`);
            setQueue(previous => ({ ...previous, pending: previous.pending.filter(item => item.id !== testCase.id) }));
            setNotice(`Test case for ${testCase.problemTitle} ${decision === "approve" ? "approved" : "rejected"}.`);
            requestAnimationFrame(() => queueTitle.current?.focus());
        } finally {
            setBusy(false);
        }
    }

    const term = query.trim().toLowerCase();
    const visible = queue.pending.filter(item => `${item.problemTitle} ${item.submittedBy}`.toLowerCase().includes(term));

    return (
        <section className="phase-panel admin-queue" aria-labelledby="admin-queue-title">
            <header className="admin-panel-heading admin-queue-heading">
                <div>
                    <h2 id="admin-queue-title" tabIndex={-1} ref={queueTitle}>Pending test cases</h2>
                    <p>Approved cases are included in grading.</p>
                </div>
                <div className="phase-actions">
                    {queue.status === "ready" && <span className="admin-queue-count">{queue.pending.length} pending</span>}
                    <button type="button" className="btn" disabled={queue.status === "loading" || busy}
                        onClick={() => setAttempt(previous => previous + 1)}>
                        {queue.status === "error" ? "Try again" : "Refresh queue"}
                    </button>
                </div>
            </header>
            {queue.status === "loading" && <p className="phase-empty" role="status">Loading the review queue…</p>}
            {queue.status === "error" && (
                <div className="phase-empty">
                    <p role="alert">Could not load the review queue.</p>
                </div>
            )}
            {notice && <p className="phase-feedback admin-queue-notice" data-tone="success" role="status">{notice}</p>}
            {queue.status === "ready" && (
                queue.pending.length ? (
                    <>
                        <div className="admin-queue-filter phase-field">
                            <label htmlFor="queue-search">Filter test cases</label>
                            <input id="queue-search" type="search" className="inp" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by problem or submitter" />
                        </div>
                        {visible.length ? (
                            <>
                                <div className="admin-queue-columns" aria-hidden="true"><span>Problem</span><span>Submitted by</span><span>Action</span></div>
                                <ul className="admin-queue-list">{visible.map(item => <ModerationCase key={item.id} testCase={item} busy={busy} onDecision={decide} />)}</ul>
                            </>
                        ) : (
                            <div className="phase-empty">
                                <h3>No matching test cases</h3>
                                <button type="button" className="btn" onClick={() => setQuery("")}>Clear search</button>
                            </div>
                        )}
                    </>
                ) : <p className="phase-empty">There are no test cases waiting for review.</p>
            )}
        </section>
    );
}

export default function AdminTestCases() {
    const { profileState, retryProfile } = useOutletContext();
    const [view, setView] = useState("moderation");
    const allowed = profileState.profile?.role === "ADMIN";

    return (
        <main className="phase-page admin-page">
            <header className="phase-heading">
                <div>
                    <h1>Admin workspace</h1>
                    {allowed && <p>Review student test-case requests and add practice problems.</p>}
                </div>
            </header>
            {profileState.status !== "ready" ? (
                <div className="phase-panel phase-empty">
                    {profileState.status === "loading" ? <p role="status">Checking admin access…</p> : (
                        <>
                            <p role="alert">{profileState.unauthorized ? "Your session could not be verified. Sign in again." : "Could not verify your access."}</p>
                            {profileState.unauthorized ? <Link className="btn" to="/login">Go to sign-in</Link> : <button type="button" className="btn" onClick={retryProfile}>Try again</button>}
                        </>
                    )}
                </div>
            ) : !allowed ? (
                <section className="phase-panel phase-empty" aria-labelledby="admin-access-title">
                    <h2 id="admin-access-title">Admin access required</h2>
                    <p>Only administrators can add problems and review test cases.</p>
                    <Link className="btn" to="/dashboard">Return to dashboard</Link>
                </section>
            ) : (
                <>
                    <div className="phase-switch admin-views" role="group" aria-label="Admin view">
                        <button type="button" aria-pressed={view === "moderation"} aria-controls="admin-moderation" onClick={() => setView("moderation")}>Test-case requests</button>
                        <button type="button" aria-pressed={view === "create"} aria-controls="admin-add-problem" onClick={() => setView("create")}>Add problem</button>
                    </div>
                    <div id="admin-moderation" hidden={view !== "moderation"}><ModerationQueue active={view === "moderation"} /></div>
                    <div id="admin-add-problem" hidden={view !== "create"}><ProblemEditor /></div>
                </>
            )}
        </main>
    );
}
