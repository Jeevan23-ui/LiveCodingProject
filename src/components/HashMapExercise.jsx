import { useState } from "react";
import Editor from "@monaco-editor/react";
import interviewApi from "../api/interviewApi";
import { useTheme } from "../theme";

const starter = "def update_count(counts, letter):\n    # Update counts in place.\n    pass\n";
const cases = [
    {
        id: "new-letter",
        title: "First occurrence",
        before: '{"A":1}',
        expected: '{"A":1,"B":1}',
        hint: "B has no entry yet. What count should it have after you see it once?",
    },
    {
        id: "existing-letter",
        title: "Repeated letter",
        before: '{"A":1,"B":1}',
        expected: '{"A":1,"B":2}',
        hint: "B already has a count. Read that count before you add one.",
    },
];

export default function HashMapExercise({ onPass }) {
    const theme = useTheme();
    const [code, setCode] = useState(starter);
    const [results, setResults] = useState([]);
    const [running, setRunning] = useState(false);
    const [error, setError] = useState("");

    async function run() {
        if (running) return;
        setRunning(true);
        setError("");
        setResults([]);
        try {
            const { data } = await interviewApi.post("/submissions/lesson/hash-map", { code });
            setResults(data);
            if (cases.every(test => data.some(result => result.id === test.id && result.verdict === "Accepted"))) {
                onPass?.();
            }
        } catch (failure) {
            setError(failure.response?.status === 400
                ? "Enter Python code up to 8,000 characters."
                : "Could not run the checks. Try again in a moment.");
        } finally {
            setRunning(false);
        }
    }

    return (
        <section className="hash-exercise" aria-labelledby="hash-exercise-title">
            <h2 id="hash-exercise-title">Update a letter count in Python</h2>
            <p>Complete <code>update_count</code>. Change the count for <code>letter</code> directly in <code>counts</code> and leave other entries alone. The runner reads the updated map after your function finishes.</p>
            <div className="hash-exercise-editor">
                <Editor height="10rem" language="python" theme={theme === "dark" ? "vs-dark" : "vs"}
                    value={code} onChange={value => {
                        setCode(value ?? "");
                        setResults([]);
                        setError("");
                    }}
                    options={{ ariaLabel: "Hash map exercise code", readOnly: running, minimap: { enabled: false }, scrollBeyondLastLine: false }} />
            </div>
            <button className="btn btn-primary" type="button" onClick={run} disabled={running || !code.trim()}>
                {running ? "Running checks…" : "Run checks"}
            </button>
            {error && <p className="phase-note" role="alert">{error}</p>}
            <div className="hash-exercise-cases" aria-live="polite" aria-busy={running}>
                {cases.map(test => {
                    const result = results.find(item => item.id === test.id);
                    const passed = result?.verdict === "Accepted";
                    return (
                        <div key={test.id}>
                            <h3>{test.title}</h3>
                            <p>Read <code>B</code> with <code>{test.before}</code>. Expected <code>{test.expected}</code>.</p>
                            {result && <p><strong>{passed ? "Passed" : result.verdict}</strong>
                                {!passed && result.output && <> · <code>{result.output}</code></>}
                            </p>}
                            <details>
                                <summary>Hint for {test.title.toLowerCase()}</summary>
                                <p>{test.hint}</p>
                            </details>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
