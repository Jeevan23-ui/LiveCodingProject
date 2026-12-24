import { frame, integers, sequenceDemo } from "./demo";
const code = `def freezing_summary(values):
    count, total = 0, 0
    for value in values:
        if value <= 0:
            count += 1
            total += value
    return count, total`;
function trace({ raw }) {
    const values = integers(raw);
    let count = 0, total = 0;
    const steps = [frame(2, "Before the scan, neither accumulator has received a reading.", values, {}, { Count: count, Total: total })];
    values.forEach((value, i) => {
        const matches = value <= 0;
        if (matches) { count++; total += value; }
        steps.push(frame(matches ? 6 : 4, matches ? "Include this reading in both summaries." : "Above freezing: skip this reading.", values, { [i]: "current" }, { Value: value, Count: count, Total: total }));
    });
    steps.push(frame(7, "All readings have been tested. Return the two summaries.", values, {}, { Count: count, Total: total }, { result: [count, total] }));
    return steps;
}
const demos = [sequenceDemo("Freezing readings", "Temperatures, separated by commas", { raw: "3,-2,0,-4" }, code, trace, raw => { integers(raw); return { raw }; })];
export default demos;
