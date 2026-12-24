import demo0 from './binary-search';
import demo1 from './sliding-window';
import demo2 from './prefix-sum';
import { verifyTrace } from './verifyTrace';

test("binary-search traces and input boundaries", () => verifyTrace(demo0, [["", -1, "0"], ["5", 0, "5"], ["2,4,7,9,12", -1, "8"], ["1,3,3", 1, "3"]]));
test("sliding-window traces and input boundaries", () => verifyTrace(demo1, [["-5,-2,-3", -5, "2"], ["1,1", 2, "2"], ["1,0,1,1,0,1", 4, null, 1], ["", 0, null, 1], ["0,0", 1, null, 1]]));
test("prefix-sum traces and input boundaries", () => verifyTrace(demo2, [["", 0, "0,0"], ["4,-1,3,2", 2, "1,3"], ["4,-1", 0, "2,2"], ["-2,-1", -3, "0,2"]]));

test("bounds, window aggregates and boundary totals match each decision", () => {
    const search = demo0[0].trace({ raw: "2,4,7,9,12", parameter: "9" });
    expect(search[0].range).toEqual([0, 4]);
    expect(search[1].range).toEqual([3, 4]);
    const fixed = demo1[0].trace({ raw: "4,-1,3", parameter: "2" });
    expect(fixed.slice(0, 2).map(frame => frame.stats.Sum)).toEqual([3, 2]);
    const variable = demo1[1].trace({ raw: "0,0" });
    expect(variable.some(frame => frame.stats.Zeros === 2)).toBe(true);
    expect(variable.at(-1).range).toEqual([1, 1]);
    const prefix = demo2[0].trace({ raw: "4,-1,3", parameter: "1,3" });
    expect(prefix[2].structure.items).toEqual(["P[0] = 0", "P[1] = 4", "P[2] = 3"]);
    expect(prefix.at(-1).range).toEqual([1, 2]);
    expect(() => demo0[0].parse("2,1", "2")).toThrow();
    expect(() => demo1[0].parse("1", "2")).toThrow();
    expect(() => demo1[1].parse("2")).toThrow();
    expect(() => demo2[0].parse("4", "0,2")).toThrow();
});
