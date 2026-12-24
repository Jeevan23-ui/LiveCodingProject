import { integers, frame, sequenceDemo } from "./demo";
const fixedCode = `def best_sum(values, k):
    total = sum(values[i] for i in range(k))
    best = total
    for right in range(k, len(values)):
        total += values[right] - values[right-k]
        best = max(best, total)
    return best`;
function bounds(left, right) { return left === right ? { [left]: "L/R" } : { [left]: "L", [right]: "R" }; }
function fixed({ raw, parameter }) {
    const values = integers(raw), k = Number(parameter), steps = [];
    let total = values.slice(0, k).reduce((a, b) => a + b, 0), best = total;
    function save(line, text, right, extra) {
        const left = right - k + 1;
        steps.push(frame(line, text, values, bounds(left, right), { Width:k, Sum:total, Best:best }, { range:[left, right], ...extra }));
    }
    save(3, "Measure the first complete window.", k - 1);
    for (let r = k; r < values.length; r++) {
        total += values[r] - values[r - k]; best = Math.max(best, total);
        save(6, `Remove ${values[r - k]}, add ${values[r]}, then compare the updated sum with the best.`, r);
    }
    save(7, "Return the largest window sum seen.", values.length - 1, { result:best }); return steps;
}
const variableCode = `def longest_stretch(bits):
    left = zeros = best = 0
    for right, bit in enumerate(bits):
        zeros += int(bit == 0)
        while zeros > 1:
            zeros -= int(bits[left] == 0)
            left += 1
        best = max(best, right - left + 1)
    return best`;
function variable({ raw }) {
    const bits = integers(raw), steps = [];
    let left = 0, zeros = 0, best = 0;
    function save(line, text, right, extra) {
        steps.push(frame(line, text, bits, right < 0 ? {} : bounds(left, right), { Zeros:zeros, Best:best }, { range:[left, right], ...extra }));
    }
    save(2, "Start with an empty window.", -1);
    bits.forEach((bit, right) => {
        zeros += Number(bit === 0); save(4, "Expand right and include the new bit.", right);
        while (zeros > 1) {
            zeros -= Number(bits[left] === 0); left++;
            save(7, "Remove the outgoing bit and test the zero count again.", right);
        }
        best = Math.max(best, right - left + 1); save(8, "The window is valid. Compare its length with the best.", right);
    });
    save(9, "Return the longest valid length.", bits.length - 1, { result:best }); return steps;
}
const fixedDemo = sequenceDemo("Fixed width · maximum sum", "Integer values", { raw:"4,-1,3,5,-2", parameter:"2" }, fixedCode, fixed, (raw, parameter) => {
    const values = integers(raw);
    if (!/^\d+$/.test(parameter) || Number(parameter) < 1 || Number(parameter) > values.length) throw new Error("Choose a width from 1 through the number of values.");
    return { raw, parameter };
});
const variableDemo = sequenceDemo("Variable width · at most one zero", "Binary values", { raw:"1,0,1,1,0,1" }, variableCode, variable, raw => {
    if (integers(raw).some(x => x !== 0 && x !== 1)) throw new Error("Use only zeroes and ones.");
    return { raw };
});
const demos = [{ ...fixedDemo, parameterLabel:"Window width" }, variableDemo];
export default demos;
