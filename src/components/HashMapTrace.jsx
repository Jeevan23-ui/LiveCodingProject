import { useRef, useState } from "react";

const letters = Array.from("ABBA");

export default function HashMapTrace() {
    const [position, setPosition] = useState(0);
    const [choice, setChoice] = useState("");
    const [feedback, setFeedback] = useState("");
    const stepHeading = useRef(null);
    const complete = position === letters.length;
    const revealed = feedback === "correct";
    const letter = letters[position];
    const counts = new Map();
    for (const seen of letters.slice(0, position + Number(revealed))) {
        counts.set(seen, (counts.get(seen) ?? 0) + 1);
    }

    function moveTo(next) {
        setPosition(next);
        setChoice("");
        setFeedback("");
        stepHeading.current?.focus();
    }

    function checkAnswer(event) {
        event.preventDefault();
        const expected = counts.has(letter) ? "update" : "create";
        setFeedback(choice === expected ? "correct" : expected);
    }

    return (
        <div className="hash-trace">
            <p>Use each letter as a <strong>key</strong> and its count as the <strong>value</strong>. Read <strong>ABBA</strong> one letter at a time.</p>
            <h3 tabIndex={-1} ref={stepHeading}>
                {complete ? "Trace complete" : `Letter ${position + 1} of ${letters.length} · ${letter}`}
            </h3>
            {counts.size ? (
                <table className="hash-trace-counts">
                    <caption>Current letter counts</caption>
                    <thead><tr><th scope="col">Key</th><th scope="col">Count</th></tr></thead>
                    <tbody>
                        {Array.from(counts, ([key, count]) => (
                            <tr key={key}><th scope="row">{key}</th><td>{count}</td></tr>
                        ))}
                    </tbody>
                </table>
            ) : <p>The map is empty.</p>}
            {!complete && !revealed && (
                <form onSubmit={checkAnswer}>
                    <fieldset className="lesson-question">
                        <legend>What should happen when you read {letter}?</legend>
                        <label>
                            <input type="radio" name="map-prediction" checked={choice === "create"} onChange={() => { setChoice("create"); setFeedback(""); }} />
                            Create an entry with count 1
                        </label>
                        <label>
                            <input type="radio" name="map-prediction" checked={choice === "update"} onChange={() => { setChoice("update"); setFeedback(""); }} />
                            Add 1 to the existing count
                        </label>
                    </fieldset>
                    <button className="btn" disabled={!choice}>Check prediction</button>
                </form>
            )}
            <p role="status">
                {feedback === "create" && `Look for ${letter} in the map. What count should a letter get the first time you see it?`}
                {feedback === "update" && `${letter} is already in the map. What happens to its count when you read it again?`}
                {revealed && (counts.get(letter) === 1
                    ? `You created the entry for ${letter} with count 1.`
                    : `You increased the count for ${letter} to ${counts.get(letter)}.`)}
            </p>
            {revealed && <button type="button" className="btn" onClick={() => moveTo(position + 1)}>
                {position === letters.length - 1 ? "Finish trace" : "Next letter"}
            </button>}
            {complete && <button type="button" className="btn" onClick={() => moveTo(0)}>Replay trace</button>}
        </div>
    );
}
