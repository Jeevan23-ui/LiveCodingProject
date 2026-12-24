import { frame, sequenceDemo } from "./demo";

const recursive = `def ways(n):
    if n < 2:
        return 1
    return ways(n - 1) + ways(n - 2)`;
const memoized = `def ways(n, cache):
    if n in cache:
        return cache[n]
    if n < 2:
        cache[n] = 1
    else:
        cache[n] = ways(n - 1, cache) + ways(n - 2, cache)
    return cache[n]`;
const tabulated = `def ways(n):
    table = [1] * (n + 1)
    for i in range(2, n + 1):
        table[i] = table[i - 1] + table[i - 2]
    return table[n]`;

function parse(raw) {
    if (!/^[0-6]$/.test(raw.trim())) throw new Error("Enter a step count from 0 through 6.");
    return { raw: raw.trim() };
}
function calls(n, memo) {
    const cache = new Map(), seen = new Set(), stack = [], steps = [];
    function save(line, text, i, extra) {
        steps.push(frame(line, text, Array.from({ length: n + 1 }, (_, k) => cache.get(k) ?? "·"), { [i]: "state" },
            { Calls: stack.join(" → "), State: i }, extra));
    }
    function solve(i) {
        stack.push(i);
        save(2, seen.has(i) ? "Visit the same subproblem again." : "Visit this subproblem for the first time.", i);
        seen.add(i);
        let value;
        if (memo && cache.has(i)) {
            value = cache.get(i);
            save(3, "Reuse the cached answer " + value + " without making child calls.", i);
        } else {
            value = 1;
            if (i >= 2) {
                const one = solve(i - 1), two = solve(i - 2);
                value = one + two;
                if (memo) cache.set(i, value);
                save(memo ? 7 : 4, "Combine the disjoint last-step choices: " + one + " + " + two + " = " + value + ".", i);
            } else {
                if (memo) cache.set(i, value);
                save(memo ? 5 : 3, "There is one way to reach this base state.", i);
            }
        }
        stack.pop();
        return value;
    }
    const result = solve(n);
    save(memo ? 8 : n < 2 ? 3 : 4, "Return the number of paths to the requested step.", n, { result });
    return steps;
}
function table(n) {
    const values = Array(n + 1).fill(1);
    const steps = [frame(2, "Initialize the table. Only the base entries are settled.", values, {}, { Target: n })];
    for (let i = 2; i <= n; i++) {
        values[i] = values[i - 1] + values[i - 2];
        steps.push(frame(4, "Compute step " + i + " as " + values[i - 1] + " + " + values[i - 2] + ".",
            values, { [i - 2]: "input", [i - 1]: "input", [i]: "write" }, { Ways: values[i] }));
    }
    steps.push(frame(5, "Read the requested entry.", values, { [n]: "answer" }, { Ways: values[n] }, { result: values[n] }));
    return steps;
}
const demos = [
    ["Repeated calls", recursive, n => calls(n, false)],
    ["Memoized calls · start with an empty cache", memoized, n => calls(n, true)],
    ["Bottom-up table", tabulated, table],
].map(([name, code, trace]) => sequenceDemo(name, "Number of steps", { raw: "4" }, code, ({ raw }) => trace(Number(raw)), parse));
export default demos;
