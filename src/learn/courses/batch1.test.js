import demo0 from './traversal';
import demo1 from './strings';
import demo2 from './arithmetic';
import { verifyTrace } from './verifyTrace';

test("traversal traces and input boundaries", () => verifyTrace(demo0, [["", [0, 0]], ["-3,0,9", [2, -3]]]));
test("strings traces and input boundaries", () => verifyTrace(demo1, [["", ""], ["A bE", "* b*"]]));
test("arithmetic traces and input boundaries", () => verifyTrace(demo2, [["0", 0], ["-1002", 3]]));

test("count, text and digit frames follow the processed prefix", () => {
    const temps = demo0[0].trace({ raw: "-2,0,5" });
    expect(temps.slice(1, 4).map(frame => [frame.stats.Count, frame.stats.Total])).toEqual([[1, -2], [2, -2], [2, -2]]);
    const text = demo1[0].trace({ raw: "AeZ" });
    expect(text.slice(1, 4).map(frame => frame.stats.Output)).toEqual(['"*"', '"**"', '"**Z"']);
    const digits = demo2[0].trace({ raw: "-407" });
    expect(digits.slice(1, 4).map(frame => frame.stats.Remaining)).toEqual([40, 4, 0]);
    expect(() => demo0[0].parse("1,,2")).toThrow();
    expect(() => demo1[0].parse("a2")).toThrow();
    expect(() => demo2[0].parse("5.3")).toThrow();
});
