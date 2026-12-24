import demo0 from './hash-sets';
import demo1 from './hash-maps';
import demo2 from './stacks';
import { verifyTrace } from './verifyTrace';

test("hash-sets traces and input boundaries", () => verifyTrace(demo0, [["", 0], ["7,7,7", 2], ["1,-1", 0]]));
test("hash-maps traces and input boundaries", () => verifyTrace(demo1, [["", {}], ["ABBA", { "A":2, "B":2 }], ["Aa", { "A":1, "a":1 }]]));
test("stacks traces and input boundaries", () => verifyTrace(demo2, [["", true], ["([])", true], ["([)]", false], ["]", false], ["((", false]]));

test("membership, frequency and stack snapshots keep earlier states intact", () => {
    const set = demo0[0].trace({ raw: "4,4" });
    expect(set.map(frame => frame.stats.Repeats)).toEqual([0, 0, 0, 0, 1, 1]);
    expect(set[2].structure.items).toEqual([4]);
    const counts = demo1[0].trace({ raw: "AA" });
    expect(counts[2].structure.items).toEqual(['"A" → 1']);
    expect(counts[4].structure.items).toEqual(['"A" → 2']);
    const brackets = demo2[0].trace({ raw: "([])" });
    expect(brackets[2].structure.items[0]).toContain("[");
    expect(brackets[3].stats.Depth).toBe(2);
    expect(brackets[4].stats.Depth).toBe(1);
    expect(() => demo0[0].parse("4.5")).toThrow();
    expect(() => demo1[0].parse("a2")).toThrow();
    expect(() => demo2[0].parse("(a)")).toThrow();
});
