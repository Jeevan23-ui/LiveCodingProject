import { frame, letters, sequenceDemo } from "./demo";
const code = `def mask_vowels(text):
    pieces = []
    for ch in text:
        if ch.lower() in "aeiou":
            pieces.append("*")
        else:
            pieces.append(ch)
    return "".join(pieces)`;
function trace({ raw }) {
    let output = "";
    const stats = () => ({ Output: JSON.stringify(output) });
    const steps = [frame(2, "Start with an empty sequence of output pieces.", raw, {}, stats())];
    [...raw].forEach((ch, i) => {
        const vowel = "aeiou".includes(ch.toLowerCase());
        output += vowel ? "*" : ch;
        steps.push(frame(vowel ? 5 : 7, vowel ? "This vowel contributes one mask character." : "Copy this character with its original case.", raw, { [i]: "read" }, stats()));
    });
    steps.push(frame(8, "Join the pieces in their original order.", raw, {}, stats(), { result: output }));
    return steps;
}
const demos = [sequenceDemo("Mask English vowels", "Letters and spaces", { raw: "Tea time" }, code, trace, raw => ({ raw: letters(raw) }))];
export default demos;
