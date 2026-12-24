import { act, fireEvent, render, screen } from "@testing-library/react";
import TracePlayer from "./TracePlayer";
import { pairDemo, pairTrace, parseExample } from "./twoPointers";

test("inward trace agrees with exhaustive distinct-index search for short sorted arrays", () => {
    for (const values of [[], [3], [2, 2], [-4, -1, 0, 2, 2, 8], [1, 3, 4, 6, 9]]) {
        for (let target = -10; target <= 20; target++) {
            const frames = pairTrace(values, target);
            const last = frames.at(-1);
            const exists = values.some((v, i) => values.slice(i + 1).includes(target - v));
            expect(last.sum !== null).toBe(exists);
            expect(last.left < last.right && values[last.left] + values[last.right] === target).toBe(exists);
            frames.slice(1).forEach((f, i) => {
                expect(f.right - f.left).toBe(frames[i].right - frames[i].left - 1);
            });
        }
    }
    expect(parseExample("", "0")).toEqual({ values: [], target: 0 });
    expect(() => parseExample("2,1", "0")).toThrow();
    expect(() => parseExample("1,,2", "3")).toThrow();
});

test("step controls and playback keep the walkthrough synchronized", () => {
    jest.useFakeTimers();
    try {
        render(<TracePlayer demo={pairDemo} walkthrough />);
        expect(screen.getByRole("button", { name: "Previous step" })).toBeDisabled();
        fireEvent.click(screen.getByRole("button", { name: "Next step" }));
        expect(screen.getByText("Decision 2 of 3")).toBeVisible();
        fireEvent.click(screen.getByRole("button", { name: "Previous step" }));
        fireEvent.click(screen.getByRole("button", { name: "Play" }));
        act(() => jest.advanceTimersByTime(1500));
        fireEvent.click(screen.getByRole("button", { name: "Pause" }));
        act(() => jest.advanceTimersByTime(3000));
        expect(screen.getByText("Decision 2 of 3")).toBeVisible();
        fireEvent.click(screen.getByRole("button", { name: "Next step" }));
        expect(screen.getByText(/Found indices 1 and 3/)).toBeVisible();
        expect(screen.getByRole("button", { name: "Next step" })).toBeDisabled();
        fireEvent.click(screen.getByRole("button", { name: "Reset" }));
        expect(screen.getByText("Decision 1 of 3")).toBeVisible();
    } finally { jest.useRealTimers(); }
});
