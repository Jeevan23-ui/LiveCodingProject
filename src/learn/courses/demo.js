export function sequenceDemo(name, inputLabel, initial, code, trace, parse) {
    return { view: "sequence", name, inputLabel, initial, code, trace, parse };
}

export function integers(raw) {
    if (!raw.trim()) return [];
    const terms = raw.split(",").map(value => value.trim());
    if (terms.length > 12 || terms.some(value => !/^-?\d{1,3}$/.test(value))) {
        throw new Error("Enter up to 12 comma-separated integers between −999 and 999.");
    }
    return terms.map(Number);
}

export function letters(raw) {
    if (!/^[a-zA-Z ]{0,12}$/.test(raw)) throw new Error("Enter up to 12 English letters or spaces.");
    return raw;
}

// Capture fresh arrays so stepping backwards always restores the exact prior state.
export function frame(line, text, values, marks, stats, extra = {}) {
    return { line, text, values: [...values], marks: { ...marks }, stats: { ...stats }, ...extra };
}
