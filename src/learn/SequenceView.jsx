import { useState } from "react";

export function SequenceFrame({ frame }) {
    return <div className="trace-board">
        <div className="trace-stats">{Object.entries(frame.stats).map(([label, value]) =>
            <span key={label}>{label} <strong>{String(value)}</strong></span>)}</div>
        <ol className="trace-array" aria-label="Indexed values">{frame.values.map((value, index) =>
            <li key={index} data-active={Boolean(frame.marks[index])}
                className={frame.range && (index < frame.range[0] || index > frame.range[1]) ? "trace-outside" : ""}>
                <small>i = {index}</small><strong>{value === " " ? "␣" : value}</strong><span>{frame.marks[index]}</span>
            </li>)}</ol>
        {!frame.values.length && !frame.structure && <p>Empty input</p>}
        {frame.structure && <div className="trace-structure"><strong>{frame.structure.label}</strong>
            {frame.structure.items.length ? <ol aria-label={frame.structure.label} className={frame.structure.stack ? "trace-stack" : ""}>
                {frame.structure.items.map((item, index) => <li key={index}>{item}</li>)}</ol> : <span> Empty</span>}</div>}
    </div>;
}

export function SequenceInputs({ demo, apply }) {
    const [input, setInput] = useState(demo.initial.raw);
    const [parameter, setParameter] = useState(demo.initial.parameter ?? "");
    const [error, setError] = useState("");
    return <details><summary>Edit example</summary><form className="stage-inputs" onSubmit={event => {
        event.preventDefault();
        try { apply(demo.parse(input, parameter)); setError(""); }
        catch (failure) { setError(failure.message); }
    }}>
        <label>{demo.inputLabel}<input className="inp" value={input} maxLength={80} onChange={e => setInput(e.target.value)} /></label>
        {demo.parameterLabel && <label>{demo.parameterLabel}<input className="inp" value={parameter} maxLength={16} onChange={e => setParameter(e.target.value)} /></label>}
        <button className="btn">Apply example</button>{error && <p role="alert">{error}</p>}
    </form></details>;
}
