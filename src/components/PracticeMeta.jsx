const DIFFICULTY_LABELS = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };

export function topicLabel(topic) {
    return topic === "DP" ? "Dynamic Programming" : topic || "Uncategorized";
}

export function Difficulty({ value }) {
    return <span className="difficulty-label" data-level={value}>{DIFFICULTY_LABELS[value] || value || "Unrated"}</span>;
}
