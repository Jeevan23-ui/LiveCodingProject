const CRITERIA = [
    { key: "relevance", label: "Answers the question" },
    { key: "depth", label: "Technical depth" },
    { key: "clarity", label: "Clarity" },
    { key: "specificity", label: "Specific details" },
];

function scoreTone(score) {
    if (score >= 7) return "mint";
    if (score >= 4) return "amber";
    return "coral";
}

function scoreWord(score) {
    if (score >= 8) return "Strong";
    if (score >= 6) return "Good";
    if (score >= 4) return "Fair";
    return "Needs work";
}

export default function InterviewFeedback({ result }) {
    return (
        <section className="phase-panel interview-feedback" aria-labelledby="evaluation-title">
            <div className="interview-feedback-heading">
                <div><h2 id="evaluation-title" tabIndex={-1}>Answer feedback</h2><p>Use this AI assessment to guide your next attempt.</p></div>
                <div className="interview-score" data-tone={scoreTone(result.overall)}>
                    <p><strong>{result.overall}</strong> / 10</p>
                    <span>{scoreWord(result.overall)}</span>
                </div>
            </div>
            {result.resume_context_available === false && <p role="status" className="phase-feedback" data-tone="warning">Resume evidence was unavailable for this review. The score and suggestion use your answer alone.</p>}
            <div className="interview-rubric">
                {CRITERIA.map(criterion => {
                    const score = result.scores[criterion.key];
                    return (
                        <div key={criterion.key}>
                            <p><span>{criterion.label}</span><span>{score} / 10</span></p>
                            <meter min={0} max={10} value={score} aria-label={criterion.label} data-tone={scoreTone(score)} />
                        </div>
                    );
                })}
            </div>
            {(result.strengths || result.improvements) && (
                <div className="interview-review">
                    {result.improvements && <div><h3>How to improve</h3><p>{result.improvements}</p></div>}
                    {result.strengths && <div><h3>What went well</h3><p>{result.strengths}</p></div>}
                </div>
            )}
        </section>
    );
}
