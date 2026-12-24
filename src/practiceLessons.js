import paths from "./practicePaths.json";
import { courses } from "./learn/courses";
import { twoPointers } from "./learn/twoPointers";

export function problemKey(title) {
    return title.trim().toLowerCase().replace(/^demo /, "");
}

export const lessons = {
    ...Object.fromEntries(Object.entries(courses).map(([id, course]) => [id, { course }])),
    "two-pointers": {
        title: "Two pointers",
        practiceTag: "Two pointers",
        description: "Track two positions while checking a sequence.",
        course: twoPointers,
        problem: "Palindrome Check",
        level: "beginner",
    },
    "hash-maps": {
        title: "Hash maps",
        practiceTag: "Hash map",
        description: "Store a value under a key and look it up later.",
        course: courses["hash-maps"],
        problem: "First Unique Letter",
        level: "intermediate",
    },
    recursion: {
        title: "Recursion",
        practiceTag: "Recursion",
        description: "Solve a smaller version of a problem until you reach a stopping case.",
        course: courses.recursion,
        problem: "Factorial",
        level: "intermediate",
    },
};

export function lessonForProblem(title, level) {
    const problem = paths[problemKey(title)];
    if (!problem?.[level]) return undefined;
    return Object.keys(lessons).find(id =>
        lessons[id].level === level && lessons[id].practiceTag === problem.techniques.primary
    );
}
