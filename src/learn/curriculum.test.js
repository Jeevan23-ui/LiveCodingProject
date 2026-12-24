import paths from "../practicePaths.json";
import { curriculum, matchProblems, published, studyPlan } from "./curriculum";

test("every catalogue problem is reachable and every prerequisite comes earlier", () => {
    const ids = curriculum.map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(paths)).toHaveLength(30);
    expect(new Set(curriculum.flatMap(item => item.relatedKeys))).toEqual(new Set(Object.keys(paths)));
    for (const item of curriculum) {
        expect(item.relatedKeys.length).toBeGreaterThan(0);
        for (const prerequisite of item.prerequisites) {
            expect(ids.slice(0, item.order - 1)).toContain(prerequisite);
        }
    }
});

test("joins primary and secondary mappings to instance-specific IDs", () => {
    const hash = curriculum.find(item => item.id === "hash-maps");
    const catalog = [{ id: 82, title: "Demo Two Sum" }, { id: 401, title: "Count Zero Sum Subarrays" },
        { id: 2, title: "Factorial" }];
    expect(matchProblems(hash, catalog).map(problem => problem.id)).toEqual([82, 401]);
});

test("all published lessons completed leads to review", () => {
    const rows = published.map(item => ({ technique: item.id, completed: true }));
    const plan = studyPlan(rows);
    expect(plan.completed).toBe(13);
    expect(published.filter(item => item.lesson.course)).toHaveLength(13);
    expect(plan.current).toBeUndefined();
    expect(plan.next.lesson).toBeTruthy();
});
