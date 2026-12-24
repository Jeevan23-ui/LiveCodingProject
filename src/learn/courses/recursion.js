import { frame, sequenceDemo } from "./demo";

const code = `def factorial(n):
    if n == 0:
        return 1
    child = factorial(n - 1)
    return n * child`;

function parse(raw) {
    if (!/^[0-8]$/.test(raw.trim())) throw new Error("Enter a whole number from 0 to 8.");
    return { raw: raw.trim() };
}

function trace({ raw }) {
    const calls = [], steps = [];
    function save(line, text, extra) {
        steps.push(frame(line, text, [], {}, { Depth: calls.length }, {
            structure: { label: "Call stack · newest first", stack: true, items: [...calls].reverse() }, ...extra
        }));
    }
    function visit(n) {
        calls.push("factorial(" + n + ")");
        save(2, "Enter a fresh frame with local parameter " + n + ".");
        let result = 1;
        if (n === 0) {
            save(3, "Zero is the base case. Return one.");
        } else {
            save(4, "Suspend this frame until the smaller call returns.");
            const child = visit(n - 1);
            result = n * child;
            calls[calls.length - 1] += " · child = " + child;
            save(5, "Resume this frame and multiply " + n + " by " + child + " to return " + result + ".");
        }
        calls.pop();
        save(n === 0 ? 3 : 5, "Pop the finished frame. Its return value is " + result + ".", calls.length ? {} : { result });
        return result;
    }
    visit(Number(raw));
    return steps;
}

const demos = [sequenceDemo("Factorial call stack", "Starting number", { raw: "3" }, code, trace, parse)];
export default demos;
