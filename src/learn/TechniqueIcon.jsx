const symbols = {
    traversal: "M3 7h4v5H3z M10 7h4v5h-4z M17 7h4v5h-4z M4 17h15m-3-3 3 3-3 3",
    strings: "m3 18 5-12 5 12m-8-4h6m5-4c5-2 5 1 5 3v5m0-5c-6-1-7 5-3 5l3-1",
    arithmetic: "M5 8h8m-4-4v8m5 4h6m-6 4h6",
    "hash-sets": "M8 3C4 3 6 9 3 12c3 3 1 9 5 9m8-18c4 0 2 6 5 9-3 3-1 9-5 9m-7-8 2 2 4-5",
    "hash-maps": "m8 3-2 18m10-18-2 18M3 9h18M2 15h18",
    "two-pointers": "M2 12h7m-3-3 3 3-3 3m16-3h-7m3-3-3 3 3 3",
    "binary-search": "M3 4h18m-9 0v4m0 0-6 5m6-5 6 5m-12 0v5m12-5v5m-15 2h6m6 0h6",
    "sliding-window": "M2 8h20v9H2z M7 6v13m9-13v13m-6-16h5m-2-2 2 2-2 2",
    "prefix-sum": "M4 18h16M4 14h10M4 10h6M4 6h3",
    stacks: "m3 8 9-5 9 5-9 5-9-5zm0 5 9 5 9-5M3 17l9 5 9-5",
    recursion: "M6 7h9a5 5 0 0 1 0 10h-4m-1-6-4-4 4-4m4 12-3 2 3 3",
    greedy: "M4 20v-6h6V9h6V4h5m-14 6 4-5M7 5h4v4",
    "dynamic-programming": "M3 3h18v18H3z M9 3v18m6-18v18M3 9h18M3 15h18",
};

export default function TechniqueIcon({ id }) {
    return <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor"
        strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={symbols[id]} /></svg>;
}
