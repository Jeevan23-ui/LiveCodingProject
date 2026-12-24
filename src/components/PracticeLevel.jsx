import paths from "../practicePaths.json";

const levels = {
    beginner: "Beginner · Practise loops and conditions",
    intermediate: "Intermediate · Apply familiar data structures",
    advanced: "Advanced · Reason about efficiency and tradeoffs",
};

function storageKey() {
    const account = localStorage.getItem("practiceAccount");
    return account && "practice-level:" + account;
}

export function savedLevel() {
    const key = storageKey();
    const value = key && localStorage.getItem(key);
    return Object.hasOwn(levels, value) ? value : "";
}

export function prerequisites(title, level) {
    const key = title.trim().toLowerCase().replace(/^demo /, "");
    return paths[key]?.[level] || "";
}

export default function PracticeLevel({ value, onChange, browse = false, disabled = false }) {
    return (
        <label className="phase-field">
            Practice level
            <select className="inp" value={value} disabled={disabled} onChange={event => {
                const level = event.target.value;
                const key = storageKey();
                if (key && level) localStorage.setItem(key, level);
                onChange(level);
            }}>
                {browse && <option value="">Browse all problems</option>}
                {Object.entries(levels).map(([level, label]) => <option key={level} value={level}>{label}</option>)}
            </select>
        </label>
    );
}
