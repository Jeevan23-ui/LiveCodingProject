import { integers, frame, sequenceDemo } from "./demo";
const code = `def range_sum(values, left, stop):
    prefix = [0]
    for value in values:
        prefix.append(prefix[-1] + value)
    return prefix[stop] - prefix[left]`;
function parse(raw, parameter) {
    const values = integers(raw), terms = parameter.split(",").map(s => s.trim());
    if (terms.length !== 2 || terms.some(s => !/^\d+$/.test(s)) || Number(terms[0]) > Number(terms[1]) || Number(terms[1]) > values.length) {
        throw new Error("Enter two boundaries with 0 ≤ left ≤ stop ≤ the number of values.");
    }
    return { raw, parameter };
}
function trace({ raw, parameter }) {
    const values = integers(raw), [left, stop] = parameter.split(",").map(Number), prefix = [0], steps = [];
    function save(line, text, marks, stats, extra) {
        steps.push(frame(line, text, values, marks, stats, { structure:{ label:"Boundary totals", items:prefix.map((v, i) => `P[${i}] = ${v}`) }, ...extra }));
    }
    save(2, "Boundary zero covers no elements.", {}, { Total:0 });
    values.forEach((value, i) => {
        prefix.push(prefix.at(-1) + value);
        save(4, "Append the previous total plus the highlighted value.", { [i]:"add" }, { Total:prefix.at(-1) });
    });
    const result = prefix[stop] - prefix[left];
    save(5, `Subtract P[${left}] from P[${stop}]: ${prefix[stop]} − ${prefix[left]} = ${result}.`, {},
        { Left:left, Stop:stop, Sum:result }, { range:[left, stop - 1], result });
    return steps;
}
const demo = sequenceDemo("Half-open range sum", "Integer values", { raw:"4,-1,3,2", parameter:"1,3" }, code, trace, parse);
const demos = [{ ...demo, parameterLabel:"Left, stop" }];
export default demos;
