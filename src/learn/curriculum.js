import paths from "../practicePaths.json";
import { lessons, problemKey } from "../practiceLessons";

// Each tag is a primary or secondary approach in the Phase 2 catalogue.
// Broad input types such as "Arrays" alone do not make a problem a traversal exercise.
export const learningPaths = [
    { id: "foundations", title: "Foundations", description: "Get comfortable reading values, counting occurrences and looking things up." },
    { id: "patterns", title: "Problem-solving patterns", description: "Recognise the shape of a problem and choose a way to search or track it." },
    { id: "advanced", title: "Advanced problem-solving", description: "Break a problem into smaller decisions and reason about which results to keep." },
];

const definitions = [
    ["traversal", "foundations", "Traversal and counting", "Visit values one at a time and keep just the information you need.", "Beginner", ["Iteration", "Linear scan", "Counting"], []],
    ["strings", "foundations", "Working with strings", "Use character positions to read, compare and transform text.", "Beginner", ["Strings"], ["traversal"]],
    ["hash-sets", "foundations", "Hash sets", "Remember which values you have seen and spot a repeat.", "Beginner", ["Hash set"], ["traversal"]],
    ["hash-maps", "foundations", "Hash maps", "Pair a key with a value to count letters or find a missing partner.", "Intermediate", ["Hash map"], ["traversal", "hash-sets"]],
    ["arithmetic", "foundations", "Integer arithmetic", "Split numbers into digits and use remainders to uncover patterns.", "Beginner", ["Arithmetic", "Math"], ["traversal"]],
    ["two-pointers", "patterns", "Two pointers", "Move two positions through a sequence to compare pairs efficiently.", "Beginner", ["Two pointers"], ["traversal", "strings"]],
    ["binary-search", "patterns", "Binary search", "Use a comparison to rule out half of an ordered search space.", "Intermediate", ["Binary search"], ["traversal"]],
    ["sliding-window", "patterns", "Sliding windows", "Grow and shrink a contiguous stretch while tracking what is inside.", "Intermediate", ["Sliding window"], ["two-pointers"]],
    ["prefix-sum", "patterns", "Prefix sums", "Save running totals so you can find the sum between two positions.", "Intermediate", ["Prefix sum"], ["traversal", "arithmetic"]],
    ["stacks", "patterns", "Stacks", "Track unfinished pairs or boundaries and revisit the newest one first.", "Intermediate", ["Stack", "Monotonic stack"], ["traversal"]],
    ["recursion", "advanced", "Recursion", "Hand a smaller problem to the next call and decide when to stop.", "Intermediate", ["Recursion"], ["traversal"]],
    ["greedy", "advanced", "Greedy choices", "Choose what to keep at each step and check why that choice stays safe.", "Advanced", ["Greedy", "Boyer-Moore voting"], ["traversal"]],
    ["dynamic-programming", "advanced", "Dynamic programming", "Reuse answers to smaller problems to build the next result.", "Advanced", ["Dynamic programming"], ["recursion"]],
];

export const curriculum = definitions.map(([id, path, title, description, difficulty, tags, prerequisites], index) => {
    const relatedKeys = Object.entries(paths).filter(([, { techniques }]) =>
        [techniques.primary, ...techniques.secondary].some(tag => tags.includes(tag))
    ).map(([key]) => key);
    return { id, path, title, description, difficulty, prerequisites, order: index + 1,
        relatedKeys, lesson: lessons[id] ?? null };
});

export function matchProblems(technique, problems) {
    return problems.filter(problem => technique.relatedKeys.includes(problemKey(problem.title)));
}

export const published = curriculum.filter(technique => technique.lesson);

export function studyPlan(entries) {
    // The API orders activity by most recently opened first.
    const byId = new Map(entries.map(entry => [entry.technique, entry]));
    const completed = published.filter(item => byId.get(item.id)?.completed).length;
    const current = entries.filter(entry => !entry.completed)
        .map(entry => published.find(item => item.id === entry.technique)).find(Boolean);
    const remaining = published.filter(item => !byId.get(item.id)?.completed);
    const ready = remaining.filter(item => item.prerequisites.every(id => byId.get(id)?.completed));
    const next = current || ready[0] || remaining[0] || published[0];
    return { byId, completed, current, next };
}
