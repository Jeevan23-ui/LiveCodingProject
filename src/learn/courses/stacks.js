import { frame, sequenceDemo } from "./demo";
const code = `def balanced(text):
    stack = []
    match = {")": "(", "]": "["}
    for ch in text:
        if ch in "([":
            stack.append(ch)
        elif not stack or stack[-1] != match[ch]:
            return False
        else:
            stack.pop()
    return not stack`;
function parse(raw) {
    if (raw.length > 12 || [...raw].some(ch => !"()[]".includes(ch))) throw new Error("Use up to 12 round or square brackets.");
    return { raw };
}
function trace({ raw }) {
    const stack = [], steps = [];
    function save(line, text, marks, extra) {
        steps.push(frame(line, text, raw, marks, { Depth: stack.length }, { structure: { label: "Stack · top first", items: [...stack].reverse().map((ch, i) => ch + (i === 0 ? " ← top" : "")), stack: true }, ...extra }));
    }
    save(2, "No open brackets yet.", {});
    for (const [i, ch] of [...raw].entries()) {
        if ("([".includes(ch)) {
            stack.push(ch);
            save(6, "Push the new opener onto the top.", { [i]: "push" });
        } else {
            save(7, stack.length ? "Peek at the top before removing anything." : "The stack is empty; there is no matching opener.", { [i]: "check" });
            if (stack.at(-1) !== (ch === ")" ? "(" : "[")) {
                save(8, "Reject this unmatched closer.", { [i]: "mismatch" }, { result: false });
                return steps;
            }
            stack.pop();
            save(10, "The top matches. Pop the paired opener.", { [i]: "pop" });
        }
    }
    save(11, stack.length ? "An opener is still waiting. Reject." : "All openers were matched. Accept.", {}, { result: !stack.length });
    return steps;
}
const demos = [sequenceDemo("Balanced brackets", "Round and square brackets", { raw: "([])" }, code, trace, parse)];
export default demos;
