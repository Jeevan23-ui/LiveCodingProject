import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import api from "../api/api";
import interviewApi from "../api/interviewApi";
import { Difficulty, topicLabel } from "../components/PracticeMeta";
import PracticeLevel, { prerequisites } from "../components/PracticeLevel";
import "../practice.css";
import studyIllustration from "../assets/practice-keycaps.svg";

const TOPIC_ORDER = [
    "Arrays", "Strings", "HashMap", "HashSet", "Stack", "Binary Search",
    "Linked List", "Binary Tree", "BST", "Graphs", "Recursion", "DP",
];

function topicRank(topic) {
    const index = TOPIC_ORDER.indexOf(topic);
    return index === -1 ? TOPIC_ORDER.length : index;
}

function progressByProblem(submissions) {
    const progress = new Map();
    for (const submission of submissions) {
        const key = String(submission.problemId);
        if (progress.get(key) !== "Solved") {
            progress.set(key, submission.verdict === "ACCEPTED" ? "Solved" : "Attempted");
        }
    }
    return progress;
}

function TopicPicker({ topics, total, selected, onSelect }) {
    return (
        <aside className="catalog-topics" aria-label="Filter by topic">
            <h2>Topics</h2>
            <div className="catalog-topic-links">
                {[["All", total], ...topics].map(([topic, count]) => (
                    <button key={topic} type="button" aria-pressed={selected === topic} onClick={() => onSelect(topic)}>
                        <span>{topic === "All" ? "All topics" : topicLabel(topic)}</span><span>{count}</span>
                    </button>
                ))}
            </div>
        </aside>
    );
}

function ProblemList() {
    const [catalog, setCatalog] = useState({ problems: [], status: "loading" });
    const [history, setHistory] = useState({ progress: new Map(), status: "loading" });
    const [catalogRetry, setCatalogRetry] = useState(0);
    const [historyRetry, setHistoryRetry] = useState(0);
    const [filters, setFilters] = useSearchParams();
    const location = useLocation();
    const path = filters.get("path") || "";
    const topic = filters.get("topic") || "All";
    const difficulty = filters.get("difficulty") || "";
    const query = filters.get("q") || "";

    useEffect(() => {
        const controller = new AbortController();
        interviewApi.get("/problems", { signal: controller.signal })
            .then(({ data }) => setCatalog({ problems: data, status: "ready" }))
            .catch(() => {
                if (!controller.signal.aborted) setCatalog({ problems: [], status: "error" });
            });
        return () => controller.abort();
    }, [catalogRetry]);

    useEffect(() => {
        const controller = new AbortController();
        const config = { signal: controller.signal };
        api.get("/user/profile", config)
            .then(({ data }) => interviewApi.get("/submissions/user/" + encodeURIComponent(data.email), config))
            .then(({ data }) => setHistory({ progress: progressByProblem(data), status: "ready" }))
            .catch(() => {
                if (!controller.signal.aborted) setHistory({ progress: new Map(), status: "error" });
            });
        return () => controller.abort();
    }, [historyRetry]);

    function updateFilter(name, value, replace = false) {
        const next = new URLSearchParams(filters);
        if (value) next.set(name, value);
        else next.delete(name);
        setFilters(next, { replace, preventScrollReset: true });
    }

    function clearFilters() {
        const next = new URLSearchParams(filters);
        for (const name of ["topic", "difficulty", "q", "path"]) next.delete(name);
        setFilters(next);
    }

    function selectTopic(value) {
        updateFilter("topic", value === "All" ? "" : value);
    }

    const recommended = path ? catalog.problems.filter(problem => prerequisites(problem.title, path)) : catalog.problems;
    const topics = new Map();
    for (const problem of recommended) {
        const key = problem.topic || "Uncategorized";
        topics.set(key, (topics.get(key) || 0) + 1);
    }
    const sortedTopics = [...topics].sort(([a], [b]) => topicRank(a) - topicRank(b) || a.localeCompare(b));
    const search = query.trim().toLowerCase();
    const visible = recommended.filter(problem =>
        (topic === "All" || topic === (problem.topic || "Uncategorized")) &&
        (!difficulty || difficulty === problem.difficulty) &&
        (!search || problem.title.toLowerCase().includes(search) || topicLabel(problem.topic).toLowerCase().includes(search))
    ).sort((a, b) => topicRank(a.topic) - topicRank(b.topic) || (a.topic || "").localeCompare(b.topic || ""));
    const solved = catalog.problems.filter(problem => history.progress.get(String(problem.id)) === "Solved").length;
    const filtered = topic !== "All" || Boolean(difficulty || query || path);

    return (
        <main className="phase-page">
            <header className="phase-heading catalog-heading">
                <div>
                    <h1>Practice problems</h1>
                    <p>Find a problem, write a solution, and check it against test cases.</p>
                </div>
                <img className="section-heading-art" src={studyIllustration} alt="" />
                {history.status === "ready" && catalog.status === "ready" && catalog.problems.length > 0 && (
                    <div className="catalog-progress">
                        <p><strong>{solved}</strong> / {catalog.problems.length} solved</p>
                        <progress max={catalog.problems.length} value={solved} aria-label="Problems solved" />
                    </div>
                )}
            </header>

            <div className="catalog-layout">
                <TopicPicker topics={sortedTopics} total={recommended.length} selected={topic} onSelect={selectTopic} />
                <div className="catalog-content">
                    <PracticeLevel value={path} browse onChange={level => updateFilter("path", level)} />
                    <div className="catalog-toolbar">
                        <label className="phase-field">
                            Search problems
                            <span className="catalog-search">
                                <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="8.5" cy="8.5" r="4.75" /><path d="m12 12 4 4" /></svg>
                                <input className="inp" type="search" value={query} placeholder="Search by title or topic" onChange={event => updateFilter("q", event.target.value, true)} />
                            </span>
                        </label>
                        <div className="catalog-topic-select phase-field">
                            <label htmlFor="catalog-topic">Topic</label>
                            <select id="catalog-topic" className="inp" value={topic} onChange={event => selectTopic(event.target.value)}>
                                <option value="All">All topics</option>
                                {!topics.has(topic) && topic !== "All" && <option value={topic}>{topicLabel(topic)}</option>}
                                {sortedTopics.map(([name, count]) => <option key={name} value={name}>{topicLabel(name)} ({count})</option>)}
                            </select>
                        </div>
                        <div className="phase-field">
                            <label htmlFor="catalog-difficulty">Difficulty</label>
                            <select id="catalog-difficulty" className="inp" value={difficulty} onChange={event => updateFilter("difficulty", event.target.value)}>
                                <option value="">Any level</option>
                                <option value="EASY">Easy</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HARD">Hard</option>
                            </select>
                        </div>
                    </div>
                    {history.status === "error" && (
                        <div className="catalog-notice">
                            <p role="status">Your submission history is unavailable.</p>
                            <button type="button" className="phase-text-button" onClick={() => {
                                setHistory({ progress: new Map(), status: "loading" });
                                setHistoryRetry(count => count + 1);
                            }}>Retry history</button>
                        </div>
                    )}
                    <section className="phase-panel catalog-results" aria-label="Problem list" aria-busy={catalog.status === "loading"}>
                        <div className="catalog-result-bar">
                            <p role="status">{catalog.status === "ready" ? `${visible.length} ${visible.length === 1 ? "problem" : "problems"}` : "Problem catalog"}</p>
                            {filtered && <button type="button" className="phase-text-button" onClick={clearFilters}>Clear filters</button>}
                        </div>
                        {catalog.status === "loading" && <p role="status" className="phase-empty">Loading problems…</p>}
                        {catalog.status === "error" && (
                            <div className="phase-empty">
                                <p role="alert">Could not load problems.</p>
                                <button type="button" className="btn" onClick={() => {
                                    setCatalog({ problems: [], status: "loading" });
                                    setCatalogRetry(count => count + 1);
                                }}>Try again</button>
                            </div>
                        )}
                        {catalog.status === "ready" && visible.length === 0 && (
                            <div className="phase-empty">
                                <h2>{catalog.problems.length ? "No matching problems" : "No problems yet"}</h2>
                                <p>{catalog.problems.length ? "Try another search or clear your filters." : "Problems will appear here when they’re added to the catalog."}</p>
                            </div>
                        )}
                        {visible.length > 0 && (
                            <table className="catalog-table">
                                <caption className="sr-only">Practice problems by topic, difficulty, and submission status</caption>
                                <thead><tr><th scope="col">Problem</th><th scope="col" className="catalog-topic-column">{path ? "Prerequisites" : "Topic"}</th><th scope="col">Difficulty</th><th scope="col">Status</th></tr></thead>
                                <tbody>
                                    {visible.map(problem => {
                                        const progress = history.status === "ready" ? history.progress.get(String(problem.id)) || "Unstarted" : "—";
                                        return (
                                            <tr key={problem.id}>
                                                <th scope="row">
                                                    <Link to={`/problems/${problem.id}`} state={{ catalogSearch: location.search, practiceLevel: path }}>
                                                        {problem.title}
                                                        {!path && <span className="catalog-inline-topic">{topicLabel(problem.topic)}</span>}
                                                    </Link>
                                                    {path && <span className="catalog-inline-topic">{prerequisites(problem.title, path)}</span>}
                                                </th>
                                                <td className="catalog-topic-column">{path ? prerequisites(problem.title, path) : topicLabel(problem.topic)}</td>
                                                <td><Difficulty value={problem.difficulty} /></td>
                                                <td><span className="practice-status" data-status={progress}>{progress}</span></td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}

export default ProblemList;
