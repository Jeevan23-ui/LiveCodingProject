import { useEffect, useMemo, useState } from "react";
import { SequenceFrame, SequenceInputs } from "./SequenceView";

export function ArrayFrame({ example, frame }) {
    return <div className="trace-board">
        <div className="trace-stats"><span>Target <strong>{example.target}</strong></span>
            <span>Current sum <strong>{frame.sum === null ? "—" : `${example.values[frame.left]} + ${example.values[frame.right]} = ${frame.sum}`}</strong></span></div>
        <ol className="trace-array" aria-label="Array values and pointer positions">{example.values.map((value, index) => {
            const pointers = [index === frame.left && "left", index === frame.right && "right"].filter(Boolean).join(" + ");
            return <li key={index} data-active={Boolean(pointers)}><small>i = {index}</small><strong>{value}</strong><span>{pointers}</span></li>;
        })}</ol>
        {!example.values.length && <p>Empty array</p>}
    </div>;
}

function PairInputs({ demo, apply }) {
    const [values, setValues] = useState(demo.initial.values.join(", "));
    const [target, setTarget] = useState(String(demo.initial.target));
    const [error, setError] = useState("");
    function update(event) {
        event.preventDefault();
        try {
            apply(demo.parse(values, target));
            setError("");
        } catch (failure) { setError(failure.message); }
    }
    return <details><summary>Edit example</summary><form className="stage-inputs" onSubmit={update}>
        <label>Sorted values<input className="inp" value={values} maxLength={80} onChange={e => setValues(e.target.value)} /></label>
        <label>Target<input className="inp" value={target} maxLength={5} onChange={e => setTarget(e.target.value)} /></label>
        <button className="btn">Apply example</button>
        {error && <p role="alert">{error}</p>}
    </form></details>;
}

const views = { array: { Frame: ArrayFrame, Inputs: PairInputs }, sequence: { Frame: SequenceFrame, Inputs: SequenceInputs } };

function CodeLines({ code, active }) {
    return <pre className="stage-code" aria-label="Python walkthrough"><code>{code.split("\n").map((line, i) => (
        <span className="code-line" data-active={i + 1 === active} key={i} aria-current={i + 1 === active ? "step" : undefined}>
            <small aria-hidden="true">{i + 1}</small>{line.split(/(\b(?:def|while|if|else|return|None|len)\b)/g).map((part, j) =>
                j % 2 ? <b key={j}>{part}</b> : part)}{"\n"}
        </span>
    ))}</code></pre>;
}

export default function TracePlayer({ demo, demos, walkthrough = false }) {
    const [variant, setVariant] = useState(0);
    const selected = demos?.[variant] ?? demo;
    return <>
        {demos?.length > 1 && <label className="phase-field">Algorithm example
            <select className="inp" value={variant} onChange={event => setVariant(Number(event.target.value))}>
                {demos.map((item, i) => <option key={item.name} value={i}>{item.name}</option>)}
            </select></label>}
        <Playback key={selected.name} demo={selected} walkthrough={walkthrough} />
    </>;
}

function Playback({ demo, walkthrough }) {
    const [example, setExample] = useState(demo.initial);
    const [position, setPosition] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(1500);
    const frames = useMemo(() => demo.trace(example), [demo, example]);
    const last = position === frames.length - 1;
    useEffect(() => {
        if (!playing || last) return;
        const timer = setTimeout(() => setPosition(index => index + 1), speed);
        return () => clearTimeout(timer);
    }, [playing, position, last, speed]);
    function move(index) { setPlaying(false); setPosition(index); }
    const frame = frames[position];
    const { Frame, Inputs } = views[demo.view];
    return <section className="stage-trace" aria-label={walkthrough ? "Code dry run" : "Algorithm visualization"}>
        {!walkthrough && Inputs && <Inputs demo={demo} apply={next => { setExample(next); move(0); }} />}
        {walkthrough && <CodeLines code={demo.code} active={frame.line} />}
        <Frame example={example} frame={frame} />
        <p className="trace-decision" aria-live={playing && !last ? "off" : "polite"}><strong>Decision {position + 1} of {frames.length}</strong> {frame.text}</p>
        <div className="stage-controls">
            <button className="btn" disabled={!position} onClick={() => move(position - 1)}>Previous step</button>
            <button className="btn" disabled={last} onClick={() => move(position + 1)}>Next step</button>
            <button className="btn" disabled={last} onClick={() => setPlaying(value => !value)}>{playing && !last ? "Pause" : "Play"}</button>
            <button className="btn" onClick={() => move(0)}>Reset</button>
            <label>Speed <select value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value="2500">Slow</option><option value="1500">Normal</option><option value="750">Fast</option></select></label>
        </div>
    </section>;
}
