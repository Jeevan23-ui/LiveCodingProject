import { frame, integers, sequenceDemo } from "./demo";
const code = `def repeat_visits(values):
    seen = set()
    repeats = 0
    for value in values:
        if value in seen:
            repeats += 1
        else:
            seen.add(value)
    return repeats`;
function trace({ raw }) {
    const values = integers(raw), seen = new Set(), steps = [];
    let repeats = 0;
    function save(line, text, marks, extra) {
        steps.push(frame(line, text, values, marks, { Repeats: repeats }, { structure: { label: "Seen set", items: [...seen] }, ...extra }));
    }
    save(3, "No values have been visited.", {});
    values.forEach((value, i) => {
        const found = seen.has(value);
        save(5, found ? "Membership succeeds: this value is a repeat." : "Membership fails: this is a first visit.", { [i]: "lookup" });
        if (found) repeats++; else seen.add(value);
        save(found ? 6 : 8, found ? "Increment repeats. The member is already present." : "Insert the new member once.", { [i]: "current" });
    });
    save(9, "Return the number of visits after the first occurrence of each value.", {}, { result: repeats });
    return steps;
}
const demos = [sequenceDemo("Detect repeat visits", "Integer values", { raw: "4,1,4,2,1" }, code, trace, raw => { integers(raw); return { raw }; })];
export default demos;
