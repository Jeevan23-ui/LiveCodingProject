import { frame, letters, sequenceDemo } from "./demo";
const code = `def frequencies(text):
    counts = {}
    for ch in text:
        previous = counts.get(ch, 0)
        counts[ch] = previous + 1
    return counts`;
function trace({ raw }) {
    const counts = new Map(), steps = [];
    function save(line, text, marks, stats, extra) {
        steps.push(frame(line, text, raw, marks, stats, { structure: { label: "Key → count", items: [...counts].map(([k, v]) => JSON.stringify(k) + " → " + v) }, ...extra }));
    }
    save(2, "Start with an empty dictionary.", {}, { Keys: 0 });
    [...raw].forEach((ch, i) => {
        const previous = counts.get(ch) || 0;
        save(4, previous ? "Look up the existing entry." : "No entry yet. Use the default count.", { [i]: "lookup" }, { Previous: previous });
        counts.set(ch, previous + 1);
        save(5, previous ? "Replace this key's count with the incremented value." : "Insert the key with count one.", { [i]: "write" }, { Previous: previous, Current: previous + 1 });
    });
    save(6, "Return one entry per distinct key.", {}, { Keys: counts.size }, { result: Object.fromEntries(counts) });
    return steps;
}
const demos = [sequenceDemo("Letter frequencies", "Letters and spaces", { raw: "ABBA" }, code, trace, raw => ({ raw: letters(raw) }))];
export default demos;
