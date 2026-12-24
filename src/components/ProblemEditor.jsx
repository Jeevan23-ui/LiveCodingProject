import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import interviewApi from "../api/interviewApi";

const CORE_FIELDS = [
    ["title", "Title"],
    ["topic", "Topic"],
    ["difficulty", "Difficulty"],
    ["description", "Problem statement", 6],
    ["sampleInput", "Sample input", 4],
    ["sampleOutput", "Sample output", 4],
];

const LANGUAGE_FIELDS = [
    { label: "Python", fields: [["functionSignature", "Function signature", 2], ["driverCode", "Driver code", 6]] },
    { label: "Java", fields: [["starterCodeJava", "Starter code", 5], ["driverPrefixJava", "Driver prefix", 4], ["driverSuffixJava", "Driver suffix", 4]] },
    { label: "C++", fields: [["starterCodeCpp", "Starter code", 5], ["driverPrefixCpp", "Driver prefix", 4], ["driverSuffixCpp", "Driver suffix", 4]] },
];

const FIELDS = [...CORE_FIELDS, ...LANGUAGE_FIELDS.flatMap(language => language.fields)];

function emptyDraft() {
    return Object.fromEntries(FIELDS.map(([key]) => [key, key === "difficulty" ? "EASY" : ""]));
}

function ProblemField({ field, value, required, invalid, code, onChange }) {
    const [key, label, rows] = field;
    const id = "problem-field-" + key;
    const props = {
        id,
        value,
        required,
        "aria-invalid": invalid || undefined,
        "aria-describedby": invalid ? id + "-error" : undefined,
        className: "inp" + (code ? " admin-code-input" : ""),
        onChange: event => onChange(key, event.target.value),
    };
    return (
        <div className="phase-field">
            <label htmlFor={id}>{label}</label>
            {rows ? <textarea {...props} rows={rows} /> : <input {...props} list={key === "difficulty" ? "admin-difficulty-options" : undefined} />}
            {invalid && <p className="admin-field-error" id={id + "-error"}>Enter {label.toLowerCase()}.</p>}
        </div>
    );
}

export default function ProblemEditor() {
    const [form, setForm] = useState(emptyDraft);
    const [notice, setNotice] = useState(null);
    const [invalid, setInvalid] = useState([]);
    const [saving, setSaving] = useState(false);
    const errorSummary = useRef(null);

    function changeField(key, value) {
        setForm(previous => ({ ...previous, [key]: value }));
        if (invalid.includes(key)) setInvalid(previous => previous.filter(field => field !== key));
        if (notice && !notice.error) setNotice(null);
    }

    async function save(event) {
        event.preventDefault();
        if (saving) return;
        const missing = CORE_FIELDS.filter(([key]) => !form[key].trim()).map(([key]) => key);
        setInvalid(missing);
        setNotice(null);
        if (missing.length) {
            requestAnimationFrame(() => errorSummary.current?.focus());
            return;
        }

        setSaving(true);
        try {
            const { data } = await interviewApi.post("/admin/problems", form);
            setForm(emptyDraft());
            setNotice({ message: `Added ${data.title}.`, problemId: data.id });
        } catch (error) {
            const message = error.response?.data;
            setNotice({ error: true, message: typeof message === "string" && message.trim() ? message : "Could not add the problem. Try again." });
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="phase-panel admin-editor" aria-labelledby="admin-editor-title">
            <header className="admin-panel-heading">
                <h2 id="admin-editor-title">Create a problem</h2>
                <p>Complete the statement and sample. Add language templates as needed.</p>
            </header>
            <form noValidate onSubmit={save}>
                {invalid.length > 0 && (
                    <div className="phase-feedback admin-form-error" data-tone="error" role="alert" tabIndex={-1} ref={errorSummary}>
                        <strong>Complete the required fields</strong>
                        <ul>{CORE_FIELDS.filter(([key]) => invalid.includes(key)).map(([key, label]) => (
                            <li key={key}><a href={`#problem-field-${key}`}>{label}</a></li>
                        ))}</ul>
                    </div>
                )}
                <fieldset disabled={saving} className="admin-editor-fields">
                    <div className="admin-editor-grid">
                        {CORE_FIELDS.slice(0, 3).map(field => <ProblemField key={field[0]} field={field} value={form[field[0]]} required invalid={invalid.includes(field[0])} onChange={changeField} />)}
                    </div>
                    <datalist id="admin-difficulty-options"><option value="EASY" /><option value="MEDIUM" /><option value="HARD" /></datalist>
                    <ProblemField field={CORE_FIELDS[3]} value={form.description} required invalid={invalid.includes("description")} onChange={changeField} />
                    <div className="admin-editor-grid admin-editor-sample">
                        {CORE_FIELDS.slice(4).map(field => <ProblemField key={field[0]} field={field} value={form[field[0]]} required invalid={invalid.includes(field[0])} code onChange={changeField} />)}
                    </div>
                    <div className="admin-language-fields">
                        <h3>Starter code and test drivers</h3>
                        {LANGUAGE_FIELDS.map(language => (
                            <details className="work-disclosure" key={language.label}>
                                <summary>{language.label} templates</summary>
                                {language.fields.map(field => <ProblemField key={field[0]} field={field} value={form[field[0]]} code onChange={changeField} />)}
                            </details>
                        ))}
                    </div>
                    <div className="phase-actions admin-editor-actions">
                        <button type="submit" className="btn btn-primary">{saving ? "Adding…" : "Add problem"}</button>
                    </div>
                </fieldset>
                {notice && (
                    <div className="phase-feedback admin-editor-notice" data-tone={notice.error ? "error" : "success"}>
                        <p role={notice.error ? "alert" : "status"}>{notice.message}</p>
                        {notice.problemId && <Link className="phase-back" to={`/problems/${notice.problemId}`}>Open problem to add grading cases</Link>}
                    </div>
                )}
            </form>
        </section>
    );
}
