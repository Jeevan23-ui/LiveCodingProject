import { frame, sequenceDemo } from "./demo";

const code = `def select_meetings(intervals):
    chosen = []
    end = None
    for start, finish in sorted(intervals, key=lambda pair: pair[1]):
        if end is None or start >= end:
            chosen.append((start, finish))
            end = finish
    return len(chosen)`;

function intervals(raw) {
    if (!raw.trim()) return [];
    const pairs = raw.split(",").map(pair => pair.trim().split("-"));
    if (pairs.length > 8 || pairs.some(pair => pair.length !== 2 || pair.some(n => !/^\d{1,2}$/.test(n)) || +pair[0] >= +pair[1])) {
        throw new Error("Enter up to eight start-finish pairs from 0 to 99, each ending after its start.");
    }
    return pairs.map(pair => pair.map(Number));
}

function trace({ raw }) {
    const ordered = intervals(raw).sort((a, b) => a[1] - b[1]);
    const values = ordered.map(([start, end]) => start + "–" + end);
    const chosen = [], steps = [];
    let end = null;
    function save(line, text, marks, extra) {
        steps.push(frame(line, text, values, marks, { Finish: end ?? "none", Selected: chosen.length },
            { structure: { label: "Selected meetings", items: [...chosen] }, ...extra }));
    }
    save(4, "Order candidates by increasing finish time.", {});
    ordered.forEach(([start, finish], index) => {
        save(5, "Compare this start time with the latest accepted finish.", { [index]: "candidate" });
        if (end === null || start >= end) {
            end = finish;
            chosen.push(values[index]);
            save(7, "Accept the earliest finishing compatible meeting. The room is free again at " + finish + ".", { [index]: "accept" });
        } else {
            save(5, "Reject this meeting because its start precedes the last finish.", { [index]: "reject" });
        }
    });
    save(8, "All candidates have been considered.", {}, { result: chosen.length });
    return steps;
}

const demos = [sequenceDemo("Schedule one room", "Meetings as start-finish pairs", { raw: "0-7,1-3,3-5,4-6,5-8" },
    code, trace, raw => { intervals(raw); return { raw }; })];
export default demos;
