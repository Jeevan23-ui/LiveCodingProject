// All staged lessons use the same checkpoint and completion contract.
export function buildCourse(content, demos) {
    const stage = (id, title, kind, data) => ({ id, title, kind, required: true, ...data });
    return { id: content.id, stages: [
        stage("concept", "Understand the concept", "concept", content.concept),
        stage("pattern", "Recognize the pattern", "reading", content.pattern),
        stage("trace", content.trace.title, "visualization", { ...content.trace, demo: demos[0], demos }),
        stage("walkthrough", "Walk through the code", "walkthrough", { ...content.walkthrough, demo: demos[0], demos }),
        stage("exercise", "Guided coding", "exercise", { exercise: content.exercise }),
        stage("assessment", "Check your understanding", "assessment", {
            intro: "Score at least 3 out of 4. Use the feedback to revisit a stage and try again.", questions: content.assessment }),
        { id: "practice", title: "Independent practice", kind: "practice", intro: "Choose a related problem. Practice results are recorded separately from lesson credit." },
        { id: "finish", title: "Review your progress", kind: "finish", intro: "Complete the four stage checks, pass every coding check and score at least 3 out of 4 on the assessment." },
    ] };
}
