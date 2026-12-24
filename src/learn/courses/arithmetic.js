import { frame, sequenceDemo } from "./demo";
const code = `def digit_sum(number):
    remaining = abs(number)
    total = 0
    while remaining:
        digit = remaining % 10
        total += digit
        remaining //= 10
    return total`;
function parse(raw) {
    if (!/^-?\d{1,8}$/.test(raw.trim())) throw new Error("Enter a signed integer with up to eight digits.");
    return { raw: raw.trim() };
}
function trace({ raw }) {
    let remaining = Math.abs(Number(raw)), total = 0;
    const digits = String(remaining).split("");
    const steps = [frame(3, "Keep the magnitude and initialize the digit sum.", digits, {}, { Remaining: remaining, Total: total })];
    for (let i = digits.length - 1; remaining > 0; i--) {
        const digit = remaining % 10;
        total += digit;
        remaining = Math.floor(remaining / 10);
        steps.push(frame(7, "Add the remainder, then discard this decimal place.", digits, { [i]: "removed" }, { Digit: digit, Remaining: remaining, Total: total }));
    }
    steps.push(frame(8, "The remaining magnitude is zero. Return the accumulated sum.", digits, {}, { Total: total }, { result: total }));
    return steps;
}
const demos = [sequenceDemo("Decimal digit sum", "Signed integer", { raw: "-407" }, code, trace, parse)];
export default demos;
