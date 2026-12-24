export function verifyTrace(demos, cases) {
    for (const [raw, expected, parameter, variant = 0] of cases) {
        const demo = demos[variant];
        const example = demo.parse(raw, parameter);
        const steps = demo.trace(example);
        expect(steps.at(-1).result).toEqual(expected);
        expect(steps).toEqual(demo.trace(example));
        for (const step of steps) {
            expect(step.line).toBeGreaterThan(0);
            expect(step.line).toBeLessThanOrEqual(demo.code.split("\n").length);
            expect(step.text).toBeTruthy();
        }
    }
}
