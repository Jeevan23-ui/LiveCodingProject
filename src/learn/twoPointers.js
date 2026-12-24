// A frame describes the state before the movement named in its explanation.
export function pairTrace(values, target) {
    const frames = [];
    let left = 0, right = values.length - 1;
    while (left < right) {
        const sum = values[left] + values[right];
        const frame = { left, right, sum, line: 4 };
        if (sum === target) {
            frames.push({ ...frame, line: 6, text: `Found indices ${left} and ${right}. Their values add to ${target}.` });
            return frames;
        }
        if (sum < target) {
            frames.push({ ...frame, line: 8, text: `${sum} is too small. Even the largest remaining partner falls short with ${values[left]}. Move left one place right.` });
            left++;
        } else {
            frames.push({ ...frame, line: 10, text: `${sum} is too large. Even the smallest remaining partner exceeds the target with ${values[right]}. Move right one place left.` });
            right--;
        }
    }
    frames.push({ left, right, sum: null, line: 11, text: "Fewer than two positions remain. There is no matching pair." });
    return frames;
}

export function parseExample(input, targetText) {
    const tokens = input.trim() ? input.split(",").map(s => s.trim()) : [];
    const integer = token => /^-?\d+$/.test(token) && Math.abs(Number(token)) <= 999;
    if (tokens.length > 10 || !tokens.every(integer) || !integer(targetText.trim())) {
        throw new Error("Use up to 10 comma-separated integers and an integer target, each from −999 to 999.");
    }
    const values = tokens.map(Number);
    if (values.some((value, index) => index > 0 && value < values[index - 1])) {
        throw new Error("Put the values in nondecreasing order so the movement rule is valid.");
    }
    return { values, target: Number(targetText) };
}

export const pairDemo = {
    view: "array",
    initial: { values: [1, 3, 4, 6, 9], target: 9 },
    trace: ({ values, target }) => pairTrace(values, target), parse: parseExample,
    code: `def find_pair(values, target):
    left, right = 0, len(values) - 1
    while left < right:
        total = values[left] + values[right]
        if total == target:
            return (left, right)
        if total < target:
            left += 1
        else:
            right -= 1
    return None`,
};

const question = (prompt, options, why) => ({ prompt, options, why });

export const twoPointers = {
    id: "two-pointers",
    stages: [
        { id: "concept", title: "Understand the concept", kind: "concept", required: true,
            intro: "A pointer is an index you keep track of. With two indices, you can compare distant values without checking every possible pair.",
            paragraphs: [
                "Start with indexing, loops and comparisons. In LEVEL, compare the first L with the last L. Move inward and compare E with E. When the indices meet, every mirror pair has matched.",
                "For a target sum, a brute-force loop tries each possible pair. In a sorted array, one comparison can rule out an entire row of pairs. That is where the time saving comes from."
            ], diagram: ["L", "E", "V", "E", "L"],
            questions: [question("After checking the two outside pairs of LEVEL, where do the pointers meet?", ["At the first L", "At the middle V", "Beyond the last L"], "Each match moves both ends one step inward. Indices 0 and 4 become 1 and 3, then 2 and 2.")] },
        { id: "pattern", title: "Recognize the pattern", kind: "reading", required: true,
            intro: "Look for an order or a pairing rule that makes each movement safe.",
            paragraphs: [
                "Opposite directions: compare mirror characters for a palindrome, or compare the smallest and largest remaining numbers for a sorted target sum. A palindrome needs symmetry, not sorted letters.",
                "Same direction: one index reads the next value and another marks the next write position. In a sorted list this lets you compact consecutive duplicates in place.",
                "On unsorted input, moving an endpoint by sum can skip a solution. Sorting costs time and changes original indices. If original positions matter, a lookup table may be a better fit."
            ], questions: [
                question("Which input supports the inward target-sum rule directly?", ["An arbitrary stream of numbers", "Any array of distinct numbers", "Numbers in nondecreasing order"], "Sorted order tells you how the sum can change when one endpoint moves."),
                question("When compacting adjacent duplicates, which way do the read and write indices travel?", ["Both toward the end", "Always toward each other", "Both toward the start"], "The reader inspects each value in order. The writer advances only when keeping a value.")
            ] },
        { id: "trace", title: "Move the pointers", kind: "visualization", required: true,
            intro: "Predict which end will move, then advance one decision. Try a missing target or repeated values.", demo: pairDemo,
            questions: [question("With [2, 4, 7, 9] and target 10, which move follows 2 + 9?", ["Advance left", "Retreat right", "Advance both"], "Eleven is too large. Pairing 9 with anything larger than 2 cannot help.")] },
        { id: "walkthrough", title: "Walk through the code", kind: "walkthrough", required: true,
            intro: "Follow the highlighted Python line through one comparison at a time. The returned pair contains indices.", demo: pairDemo,
            paragraphs: ["Start at opposite ends. The strict loop condition keeps a position from pairing with itself. Return as soon as the sum matches. Otherwise discard exactly one endpoint.",
                "Each move shortens the remaining interval. For an already sorted array, time is O(n) and extra space is O(1). Trying every pair takes O(n²) time. Sorting first would add O(n log n) time."],
            questions: [question("What does find_pair([3], 6) return?", ["None", "(0, 0)", "(0, 1)"], "The loop requires two different indices. With one value, left equals right before the first comparison.")] },
        { id: "exercise", title: "Guided coding", kind: "exercise", required: true,
            exercise: { title: "Count pairs below a limit", description: "Given sorted integers, return the number of index pairs i < j whose sum is strictly below limit. Count equal values at different positions separately. Aim for one inward pass.",
                example: "For [1, 2, 4, 7] and limit 7, the pairs (1, 2), (1, 4) and (2, 4) qualify. Return 3. For [] return 0.",
                starter: `def count_below(values, limit):
    left, right = 0, len(values) - 1
    count = 0
    while left < right:
        if values[left] + values[right] < limit:
            # How many partners fit with values[left]?
            left += 1
        else:
            right -= 1
    return count` } },
        { id: "assessment", title: "Check your understanding", kind: "assessment", required: true,
            intro: "Score at least 3 out of 4. You can revisit any stage and try again.",
            questions: [
                question("Why can the sorted search finish in linear time?", ["Every sum is unique", "It checks only even indices", "Each move permanently rules out an endpoint"], "The interval shrinks at every step and neither pointer turns back."),
                question("For [1, 3, 6, 8] and target 7, which pair of values is compared second?", ["1 and 6", "3 and 8", "3 and 6"], "1 + 8 is too large, so the right pointer moves to 6."),
                question("What does find_pair([2, 2, 5], 4) return?", ["(0, 2)", "(0, 1)", "None"], "The two 2s are at different indices. The first comparison drops 5, then the sum matches."),
                question("Which task suits a read pointer and a write pointer?", ["Finding the median of an unsorted stream", "Counting distinct words with a dictionary", "Keeping one copy of each value in a sorted array"], "Consecutive equal values can be skipped while each new value is written to the next free position.")
            ] },
        { id: "practice", title: "Independent practice", kind: "practice", intro: "Choose a problem to apply the technique on your own. Practice submissions are tracked separately." },
        { id: "finish", title: "Review your progress", kind: "finish", intro: "Complete the four stage checks, pass every coding check and score at least 3 out of 4 on the assessment to finish this lesson." },
    ],
};
