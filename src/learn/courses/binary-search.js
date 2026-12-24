import { integers, frame, sequenceDemo } from "./demo";
const code = `def find(values, target):
    low, high = 0, len(values) - 1
    while low <= high:
        mid = (low + high) // 2
        if values[mid] == target:
            return mid
        if values[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`;
function parse(raw, parameter) {
    const values = integers(raw);
    if (values.some((v, i) => i > 0 && v < values[i - 1])) throw new Error("Use nondecreasing values.");
    if (!/^-?\d{1,3}$/.test(parameter)) throw new Error("Enter an integer target from −999 to 999.");
    return { raw, parameter };
}
function trace({ raw, parameter }) {
    const values = integers(raw), target = Number(parameter), steps = [];
    let low = 0, high = values.length - 1;
    function save(line, text, mid, extra) {
        const marks = {};
        for (const [index, label] of [[low, "low"], [mid, "mid"], [high, "high"]]) {
            if (index != null && index >= 0 && index < values.length) marks[index] = [marks[index], label].filter(Boolean).join("/");
        }
        steps.push(frame(line, text, values, marks, { Target: target, Low: low, High: high }, { range: [low, high], ...extra }));
    }
    while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        save(4, "Inspect the midpoint of the inclusive candidate interval.", mid);
        if (values[mid] === target) {
            save(6, "Equality proves a match at this index.", mid, { result: mid }); return steps;
        }
        if (values[mid] < target) {
            low = mid + 1; save(8, "The midpoint was too small. Drop it and all smaller positions.", null);
        } else {
            high = mid - 1; save(10, "The midpoint was too large. Drop it and all larger positions.", null);
        }
    }
    save(11, "The interval is empty. Return the missing-index sentinel.", null, { result: -1 });
    return steps;
}
const demo = sequenceDemo("Sorted lookup", "Sorted integer values", { raw: "2,4,7,9,12", parameter: "9" }, code, trace, parse);
const demos = [{ ...demo, parameterLabel: "Target" }];
export default demos;
