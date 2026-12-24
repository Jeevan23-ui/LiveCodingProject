import recursion from "./recursion";
import greedy from "./greedy";
import dp from "./dynamic-programming";
import { verifyTrace } from "./verifyTrace";

test("factorial unwinds suspended frames including the zero base case", () => {
    verifyTrace(recursion, [["0", 1], ["1", 1], ["4", 24]]);
    const frames = recursion[0].trace({ raw: "3" });
    expect(Math.max(...frames.map(f => f.stats.Depth))).toBe(4);
    expect(frames.at(-1).stats.Depth).toBe(0);
    expect(() => recursion[0].parse("-1")).toThrow();
});

test("earliest finish handles overlap, touching endpoints and empty schedules", () => {
    verifyTrace(greedy, [["", 0], ["0-7,1-3,3-5", 2], ["1-2,1-2", 1]]);
    expect(() => greedy[0].parse("3-1")).toThrow();
});

test("all three stair algorithms agree and memoization reuses a state", () => {
    for (const variant of [0, 1, 2]) {
        verifyTrace(dp, [["0", 1, null, variant], ["1", 1, null, variant], ["6", 13, null, variant]]);
    }
    expect(dp[1].trace({ raw: "4" }).some(f => f.line === 3)).toBe(true);
    expect(() => dp[0].parse("30")).toThrow();
});
