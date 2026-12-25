import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "./App";
import api from "./api/api";
import interviewApi from "./api/interviewApi";
import prepApi from "./api/prepApi";

jest.mock("./api/api", () => ({ get: jest.fn(), post: jest.fn(), put: jest.fn() }));
jest.mock("./api/interviewApi", () => ({ get: jest.fn(), post: jest.fn(), put: jest.fn() }));
jest.mock("./api/prepApi", () => ({ post: jest.fn() }));
jest.mock("@monaco-editor/react", () => ({
    __esModule: true,
    loader: { config: jest.fn() },
    default: ({ value, onChange, options }) => <textarea aria-label={options?.ariaLabel || "Solution code"} value={value} onChange={event => onChange(event.target.value)} />,
}));

const email = "student@example.test";
const problems = [
    { id: 11, title: "Pair With Target", topic: "Arrays", difficulty: "EASY" },
    { id: 12, title: "Reverse String", topic: "Strings", difficulty: "MEDIUM" },
];
const submissions = [
    { id: 3, problemId: 11, verdict: "ACCEPTED", language: "python" },
    { id: 2, problemId: 11, verdict: "ACCEPTED", language: "java" },
    { id: 1, problemId: 12, verdict: "WRONG_ANSWER", language: "cpp" },
];

function open(path, authenticated = true) {
    if (authenticated) {
        localStorage.setItem("token", "test-token");
        localStorage.setItem("practiceAccount", email);
    }
    window.history.replaceState({}, "", path);
    return render(<App />);
}

function enter(label, value) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    api.put.mockResolvedValue({ status: 204 });
    api.post.mockImplementation(async (_url, body) => ({
        data: { progress: { current: body.stage || "concept", stages: [], completed: false } },
    }));
    api.get.mockImplementation(path => Promise.resolve({
        data: path === "/user/profile" ? { email, name: "QA Student", role: "STUDENT" } : null,
    }));
    interviewApi.get.mockImplementation(path => {
        const responses = {
            "/problems": problems,
            "/problems/11": { ...problems[0], description: "Find a pair.", functionSignature: "def find_pair(values):" },
            ["/submissions/user/" + encodeURIComponent(email)]: submissions,
            "/submissions/analytics": [
                { topic: "Arrays", attempts: 2, passed: 2 },
                { topic: "Strings", attempts: 1, passed: 0 },
            ],
        };
        return Promise.resolve({ data: responses[path] || [] });
    });
});

test("shows a new learner the published lesson sequence and real catalogue links", async () => {
    api.get.mockImplementation(async path => ({ data: path === "/user/lesson-progress" ? [] : { email } }));
    open("/learn");
    const start = await screen.findByText("Start learning");
    expect(start).toHaveRole("link");
    expect(start).toHaveAttribute("href", "/learn/traversal");
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
    expect(screen.queryAllByText("Lesson planned")).toHaveLength(0);
    const strings = screen.getAllByRole("listitem").find(item =>
        within(item).queryByRole("heading", { name: "Working with strings" })
    );
    fireEvent.click(within(strings).getByText("1 practice problem"));
    expect(within(strings).getByRole("link", { name: "Reverse String" })).toHaveAttribute("href", "/problems/12");
});

test("resumes the last unfinished lesson and offers review for completed lessons", async () => {
    const entries = [{ technique: "recursion", completed: false }, { technique: "two-pointers", completed: true }];
    api.get.mockImplementation(async path => ({ data: path === "/user/lesson-progress" ? entries : { email } }));
    open("/learn");
    expect(await screen.findByRole("link", { name: "Continue learning" })).toHaveAttribute("href", "/learn/recursion");
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "1");
    expect(screen.getByRole("link", { name: "Review lesson: Two pointers" })).toHaveAttribute("href", "/learn/two-pointers");
});

test("shows unavailable progress separately from an empty learning history", async () => {
    api.get.mockResolvedValueOnce({ data: { email } }).mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce({ data: [] });
    open("/learn");
    expect(await screen.findByRole("alert")).toHaveTextContent("Your progress could not be loaded");
    expect(screen.queryByRole("progressbar")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: "Start learning" })).toBeVisible();
});

test("dashboard distinguishes completed lessons from started lessons and resumes the current one", async () => {
    const entries = [{ technique: "recursion", completed: false }, { technique: "two-pointers", completed: true }];
    api.get.mockImplementation(async path => ({
        data: path === "/user/lesson-progress" ? entries : path === "/user/profile" ? { email } : null,
    }));
    open("/dashboard");
    const panel = within(await screen.findByRole("region", { name: "My learning progress" }));
    expect(await panel.findByRole("progressbar")).toHaveAttribute("value", "1");
    expect(panel.getByText(/1 in progress/)).toBeVisible();
    expect(panel.getByRole("link", { name: /Continue/ })).toHaveAttribute("href", "/learn/recursion");
});

test("a stage check records evidence and a failed save can be retried", async () => {
    const progress = { current: "concept", completed: false, stages: [] };
    api.post.mockResolvedValueOnce({ data: { progress } }).mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce({ data: { progress: { ...progress, stages: ["concept"] }, correct: [true], message: "1 of 1 correct." } });
    open("/learn/two-pointers");
    fireEvent.click(await screen.findByLabelText("At the middle V"));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save");
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByText("1 of 1 correct.")).toBeVisible();
    expect(api.post).toHaveBeenLastCalledWith("/user/lessons/two-pointers/action", { type: "check", stage: "concept", answers: [1] });
});

test("guided exercise uses the authenticated grader and supplies the tutor with the draft and verdict", async () => {
    const progress = { current: "exercise", stages: [], completed: false };
    api.post.mockResolvedValueOnce({ data: { progress } }).mockResolvedValueOnce({
        data: { progress: { ...progress, exerciseScore: 2, exerciseTotal: 6 }, message: "Check equality." }
    });
    prepApi.post.mockResolvedValueOnce({ data: { hint: "Which partners fit?" } });
    open("/learn/two-pointers");
    await screen.findByLabelText("Guided Python exercise");
    enter("Guided Python exercise", "def count_below(values, limit): return 0");
    fireEvent.click(screen.getByRole("button", { name: "Run checks" }));
    expect(await screen.findByRole("status")).toHaveTextContent("2 of 6");
    fireEvent.click(screen.getByRole("button", { name: "Get a tutor hint" }));
    expect(await screen.findByText("Which partners fit?")).toBeVisible();
    expect(prepApi.post).toHaveBeenCalledWith("/tutor/hint", expect.objectContaining({
        has_draft: true, last_verdict: "Wrong answer", last_output: "Check equality.", level: 1
    }));
});

test("opens the staged recursion lesson on the existing route", async () => {
    open("/learn/recursion");
    expect(await screen.findByRole("heading", { name: "Recursion" })).toBeVisible();
    expect(await screen.findByLabelText("1")).toBeVisible();
    expect(screen.getByRole("button", { name: /Follow the calls and returns/ })).toBeVisible();
});

test("protects Dashboard when signed out without fetching profile data", async () => {
    open("/dashboard", false);
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeVisible();
    expect(window.location.pathname).toBe("/login");
    expect(api.get).not.toHaveBeenCalled();
});

test.each(["/problems", "/problems/11", "/prep", "/learn", "/admin"])(
    "redirects signed-out visitors from %s",
    async path => {
        open(path, false);
        expect(await screen.findByRole("heading", { name: "Sign in" })).toBeVisible();
        expect(window.location.pathname).toBe("/login");
        expect(api.get).not.toHaveBeenCalled();
    }
);

test("rejects an invalid stored token before showing protected content", async () => {
    api.get.mockRejectedValueOnce({ response: { status: 401 } });
    open("/prep");
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeVisible();
    expect(localStorage.getItem("token")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Interview Studio" })).toBeNull();
});

test("allows retry when session verification is temporarily unavailable", async () => {
    api.get.mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce({ data: { email, name: "QA Student", role: "STUDENT" } });
    open("/dashboard");
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not verify your session");
    expect(localStorage.getItem("token")).toBe("test-token");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Welcome back, QA Student" })).toBeVisible();
});

test("handles invalid credentials, then signs in and stores the normalized practice account", async () => {
    api.post.mockRejectedValueOnce({ response: { status: 401 } }).mockResolvedValueOnce({ data: { token: "new-token" } });
    open("/login", false);
    enter("Email address", "Student@example.test");
    enter("Password", "test-password");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("heading", { name: "Welcome back, QA Student" })).toBeVisible();
    expect(localStorage.getItem("token")).toBe("new-token");
    expect(localStorage.getItem("practiceAccount")).toBe(email);
});

test("counts distinct solved problems while computing rates from all attempts", async () => {
    open("/dashboard");
    const totals = await screen.findByRole("region", { name: "Submission totals" });
    expect(totals).toHaveTextContent(/Problems solved\s*1/);
    expect(totals).toHaveTextContent(/Submissions\s*3/);
    expect(totals).toHaveTextContent(/Acceptance rate\s*67%/);
    expect(await screen.findByRole("link", { name: "Practice Strings" })).toHaveAttribute("href", "/problems?topic=Strings");
    expect(screen.getByText("0 of 1 accepted")).toBeVisible();
});

test("combines URL topic, difficulty, and search and distinguishes submission statuses", async () => {
    open("/problems?topic=Arrays");
    expect(await screen.findByText("Solved")).toBeVisible();
    expect(screen.queryByRole("link", { name: /Reverse String/ })).toBeNull();
    enter("Difficulty", "MEDIUM");
    expect(await screen.findByText("No matching problems")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Search problems" }), { target: { value: "reverse" } });
    expect(await screen.findByText("Attempted")).toBeVisible();
    expect(screen.queryByRole("link", { name: /Pair With Target/ })).toBeNull();
    expect(window.location.search).toBe("?q=reverse");
});

test("practice paths recommend by prerequisites and carry the level into tutor requests", async () => {
    const catalog = [
        { ...problems[0], title: "Demo Two Sum" },
        { ...problems[1], title: "Fibonacci Number", topic: "DP" },
        { id: 13, title: "Climbing Stairs", topic: "DP", difficulty: "EASY" },
        { id: 14, title: "Unmapped problem", topic: "Arrays", difficulty: "EASY" },
    ];
    interviewApi.get.mockImplementation(async path => ({
        data: path === "/problems" ? catalog : path === "/problems/11" ? { ...catalog[0], description: "Find a pair." } : [],
    }));
    prepApi.post.mockResolvedValue({ data: { hint: "Which value is missing?" } });
    open("/problems");
    await screen.findByRole("link", { name: /Unmapped problem/ });
    enter("Practice level", "beginner");
    expect(screen.getByRole("link", { name: /Fibonacci Number/ })).toBeVisible();
    expect(screen.queryByRole("link", { name: /Two Sum/ })).toBeNull();
    enter("Practice level", "advanced");
    expect(screen.getByRole("link", { name: /Climbing Stairs/ })).toBeVisible();
    expect(screen.queryByRole("link", { name: /Fibonacci Number/ })).toBeNull();
    enter("Practice level", "");
    expect(screen.getByRole("link", { name: /Unmapped problem/ })).toBeVisible();
    enter("Practice level", "intermediate");
    fireEvent.click(screen.getByRole("link", { name: /Two Sum/ }));
    await screen.findByRole("heading", { name: "Demo Two Sum" });
    expect(screen.getByLabelText("Practice level")).toHaveValue("intermediate");
    enter("Solution code", "working draft");
    fireEvent.click(screen.getByRole("button", { name: "Get a hint" }));
    await screen.findByText("Which value is missing?");
    expect(prepApi.post).toHaveBeenLastCalledWith("/tutor/hint", expect.objectContaining({
        focus: "intermediate", has_draft: true, code: "working draft",
    }));
    enter("Practice level", "beginner");
    expect(screen.getByLabelText("Solution code")).toHaveValue("working draft");
    expect(screen.getByText("0 hints viewed")).toBeVisible();
});

test("checks a technique exercise and returns to the same language and draft", async () => {
    interviewApi.get.mockResolvedValue({ data: {
        id: 11, title: "Demo Two Sum", description: "Find a pair.", functionSignature: "def solve(value):",
    } });
    open("/problems/11");
    await screen.findByRole("heading", { name: "Demo Two Sum" });
    enter("Language", "java");
    enter("Solution code", "my Java draft");
    enter("Practice level", "intermediate");
    fireEvent.click(screen.getByRole("link", { name: "Learn hash maps" }));
    await screen.findByRole("heading", { name: "Hash maps" });
    const check = await screen.findByRole("button", { name: "Check answer" });
    expect(check).toBeDisabled();
    fireEvent.click(screen.getByRole("link", { name: "Return to Demo Two Sum" }));
    await screen.findByRole("heading", { name: "Demo Two Sum" });
    expect(screen.getByLabelText("Language")).toHaveValue("java");
    expect(screen.getByLabelText("Solution code")).toHaveValue("my Java draft");
    expect(screen.getByLabelText("Practice level")).toHaveValue("intermediate");
    expect(prepApi.post).not.toHaveBeenCalled();
});

test("replays frequency updates and resets the saved hash map trace", async () => {
    open("/learn/hash-maps");
    fireEvent.click(await screen.findByRole("button", { name: /Build a frequency table/ }));
    const next = await screen.findByRole("button", { name: "Next step" });
    fireEvent.click(next);
    fireEvent.click(next);
    expect(screen.getByText(/"A".*1/)).toBeVisible();
    for (let i = 0; i < 4; i++) fireEvent.click(next);
    expect(screen.getByText(/"B".*2/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("button", { name: "Previous step" })).toBeDisabled();
});

test("hash map coding uses the authenticated grader and allows correcting a failed run", async () => {
    const progress = { current: "exercise", stages: [], completed: false };
    api.post.mockResolvedValueOnce({ data: { progress } })
        .mockResolvedValueOnce({ data: { progress: { ...progress, exerciseScore: 2, exerciseTotal: 5 }, message: "Consider repeated labels." } })
        .mockResolvedValueOnce({ data: { progress: { ...progress, stages: ["exercise"], exerciseScore: 5, exerciseTotal: 5 }, message: "All exercise checks passed." } });
    open("/learn/hash-maps");
    const editor = await screen.findByLabelText("Guided Python exercise");
    fireEvent.change(editor, { target: { value: "first draft" } });
    fireEvent.click(screen.getByRole("button", { name: "Run checks" }));
    expect(await screen.findByRole("status")).toHaveTextContent("2 of 5");
    fireEvent.change(editor, { target: { value: "revised draft" } });
    fireEvent.click(screen.getByRole("button", { name: "Run checks" }));
    expect(await screen.findByText(/5 of 5 checks passed/)).toBeVisible();
    expect(api.post).toHaveBeenLastCalledWith("/user/lessons/hash-maps/exercise", { code: "revised draft" });
    expect(api.put).not.toHaveBeenCalled();
});

test("opens First Unique Letter directly from the hash map lesson and restores its draft on return", async () => {
    const problem = { id: 87, title: "First Unique Letter", description: "Find the first unique letter.", functionSignature: "def solve(value):" };
    interviewApi.get.mockImplementation(async path => ({ data: path === "/problems" ? [problem] : path === "/problems/87" ? problem : [] }));
    open("/learn/hash-maps");
    fireEvent.click(await screen.findByRole("button", { name: /Independent practice/ }));
    const practice = await screen.findByRole("link", { name: "First Unique Letter" });
    expect(practice).toHaveAttribute("href", "/problems/87");
    fireEvent.click(practice);
    await screen.findByRole("heading", { name: problem.title });
    expect(screen.getByLabelText("Practice level")).toHaveValue("intermediate");
    const draft = "def solve(value):\n    counts = {}";
    enter("Solution code", draft);
    fireEvent.click(screen.getByRole("link", { name: "Learn hash maps" }));
    const back = await screen.findByRole("link", { name: "Return to First Unique Letter" });
    expect(screen.queryByRole("link", { name: "Practise First Unique Letter" })).toBeNull();
    fireEvent.click(back);
    await screen.findByRole("heading", { name: problem.title });
    expect(screen.getByLabelText("Solution code")).toHaveValue(draft);
    expect(screen.getByLabelText("Practice level")).toHaveValue("intermediate");
});

test("preserves language drafts and separates runner failures from code failures", async () => {
    interviewApi.post.mockRejectedValueOnce({ response: { status: 503 } })
        .mockResolvedValueOnce({ data: { verdict: "WRONG_ANSWER", output: "Passed 0/1 test cases." } });
    const { unmount } = open("/problems/11");
    await screen.findByRole("heading", { name: "Pair With Target" });
    enter("Solution code", "def find_pair(values): return []");
    enter("Language", "java");
    enter("Solution code", "class Solution {}");
    enter("Language", "python");
    expect(screen.getByLabelText("Solution code")).toHaveValue("def find_pair(values): return []");
    unmount();
    open("/problems/11");
    await screen.findByRole("heading", { name: "Pair With Target" });
    expect(screen.getByLabelText("Solution code")).toHaveValue("def find_pair(values): return []");
    fireEvent.click(screen.getByRole("button", { name: "Submit code" }));
    expect(await screen.findByText(/code runner is unavailable/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Explain with AI tutor" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Submit code" }));
    expect(await screen.findByText("Wrong answer")).toBeVisible();
    prepApi.post.mockResolvedValue({ data: { fallback: true, explanation: "The tutor could not explain this right now." } });
    fireEvent.click(screen.getByRole("button", { name: "Explain with AI tutor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The tutor could not explain this right now.");
    expect(screen.queryByRole("heading", { name: "What went wrong" })).toBeNull();
});

test("labels the sample as ungraded and explains when hidden tests are missing", async () => {
    interviewApi.post.mockResolvedValueOnce({ data: { verdict: "ACCEPTED", output: "Passed 1/1 test cases." } })
        .mockRejectedValueOnce({ response: { status: 409, data: "Grading opens when an admin approves a hidden test." } });
    open("/problems/11");
    fireEvent.click(await screen.findByRole("button", { name: "Run sample" }));
    expect(await screen.findByText("Accepted")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Sample results (ungraded)" })).toBeVisible();
    expect(interviewApi.post).toHaveBeenCalledWith("/submissions?sampleOnly=true", expect.objectContaining({ problemId: 11 }));
    expect(screen.queryByRole("button", { name: "Reveal solution" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Submit code" }));
    expect(await screen.findByText(/Grading opens when an admin/)).toBeVisible();
});

test.each(["Demo Two Sum", "Count Vowels", "New catalog problem"])("%s allows consecutive clues before submission", async title => {
    interviewApi.get.mockResolvedValue({ data: { id: 11, title, description: "Practice", functionSignature: "def solve(x):" } });
    prepApi.post.mockImplementation(async (_, request) => ({
        data: { hint: request.explain ? "Try a smaller example." : `Clue ${request.level}` }
    }));
    open("/problems/11");
    await screen.findByRole("heading", { name: title });
    enter("Solution code", "");
    fireEvent.click(screen.getByRole("button", { name: "Get a hint" }));
    await screen.findByText("Clue 1");
    fireEvent.click(screen.getByRole("button", { name: "Explain this hint" }));
    await screen.findByText("Try a smaller example.");
    expect(screen.getByText("1 hint viewed")).toBeVisible();
    for (let level = 2; level <= 5; level++) {
        fireEvent.click(screen.getByRole("button", { name: "Next hint" }));
        await screen.findByText(`Clue ${level}`);
    }
    expect(interviewApi.post).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Reveal solution" })).toBeNull();
    interviewApi.post.mockResolvedValueOnce({ data: { verdict: "WRONG_ANSWER", output: "Passed 1/3 test cases." } });
    fireEvent.click(screen.getByRole("button", { name: "Submit code" }));
    await screen.findByText("Wrong answer");
    enter("Solution code", "changed draft");
    fireEvent.click(screen.getByRole("button", { name: "Next hint" }));
    await screen.findByText("Clue 6");
    expect(prepApi.post).toHaveBeenLastCalledWith("/tutor/hint", expect.objectContaining({
        code: "changed draft", last_verdict: null, level: 6, previous_hint: "Clue 5",
    }));
});

test("generates a round, evaluates an answer, and restores the technical draft", async () => {
    prepApi.post.mockResolvedValueOnce({ data: { questions: ["How did you test the app?", "What would you improve?"] } })
        .mockResolvedValueOnce({ data: { overall: 7, scores: { relevance: 7, depth: 7, clarity: 7, specificity: 7 } } });
    const { unmount } = open("/prep");
    fireEvent.click(await screen.findByRole("button", { name: "Generate questions" }));
    await screen.findByRole("heading", { name: "How did you test the app?" });
    enter("Your answer", "I ran integration tests.");
    fireEvent.click(screen.getByRole("button", { name: "Evaluate answer" }));
    expect(await screen.findByRole("heading", { name: "Answer feedback" })).toBeVisible();
    expect(screen.getByText("1 of 2 answers reviewed")).toBeVisible();
    unmount();
    open("/prep");
    expect(await screen.findByLabelText("Your answer")).toHaveValue("I ran integration tests.");
    expect(screen.getByText("1 of 2 answers reviewed")).toBeVisible();
});

test("preserves the first interview answer across a failed revision and reload", async () => {
    const score = { relevance: 8, depth: 8, clarity: 8, specificity: 8 };
    prepApi.post.mockResolvedValueOnce({ data: { questions: ["How did you test it?"], excerpts: ["Built a scheduler."] } })
        .mockResolvedValueOnce({ data: { overall: 8, scores: score, improvements: "Name one failure case." } })
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce({ data: { overall: 9, scores: score, improvements: "Explain the retry.", resume_context_available: false } });
    const { unmount } = open("/prep");
    fireEvent.click(await screen.findByRole("button", { name: "Generate questions" }));
    await screen.findByText("Built a scheduler.");
    enter("Your answer", "I tested it.");
    fireEvent.click(screen.getByRole("button", { name: "Evaluate answer" }));
    await screen.findByText("Name one failure case.");
    const retry = screen.getByRole("button", { name: "Evaluate revision" });
    expect(retry).toBeDisabled();
    enter("Your answer", "I simulated two jobs claiming the same slot.");
    fireEvent.click(retry);
    await screen.findByRole("alert");
    expect(screen.getByText("Name one failure case.")).toBeVisible();
    fireEvent.click(retry);
    await screen.findByText(/Resume evidence was unavailable/);
    expect(prepApi.post).toHaveBeenLastCalledWith("/evaluate-answer", expect.objectContaining({ excerpt: "Built a scheduler." }));
    unmount();
    open("/prep");
    const comparison = await screen.findByRole("region", { name: "Compare answers" });
    expect(comparison).toHaveTextContent("I tested it.");
    expect(comparison).toHaveTextContent("I simulated two jobs claiming the same slot.");
    expect(screen.getByText("1 of 1 answers reviewed")).toBeVisible();
});

test("keeps behavioral revisions and drafts with their question", async () => {
    prepApi.post.mockResolvedValueOnce({ data: { feedback: "Describe what you did." } })
        .mockResolvedValueOnce({ data: { feedback: "The action is clear." } });
    open("/prep");
    fireEvent.click(await screen.findByRole("button", { name: "Behavioral" }));
    enter("Your answer", "We had a disagreement.");
    fireEvent.click(screen.getByRole("button", { name: "Get feedback" }));
    await screen.findByText("Describe what you did.");
    enter("Your answer", "I asked each teammate to explain their concern.");
    fireEvent.click(screen.getByRole("button", { name: "Review revision" }));
    await screen.findByText("The action is clear.");
    const prompt = screen.getByLabelText("Choose a prompt");
    const first = prompt.value;
    enter("Choose a prompt", prompt.options[1].value);
    expect(screen.getByLabelText("Your answer")).toHaveValue("");
    expect(screen.queryByRole("region", { name: "Compare answers" })).toBeNull();
    enter("Choose a prompt", first);
    expect(screen.getByRole("region", { name: "Compare answers" })).toHaveTextContent("We had a disagreement.");
});

test("denies a student access to Admin before issuing moderation requests", async () => {
    open("/admin");
    expect(await screen.findByRole("heading", { name: "Admin access required" })).toBeVisible();
    expect(interviewApi.get).not.toHaveBeenCalled();
});

test("confirms an admin moderation decision and removes the case after success", async () => {
    api.get.mockResolvedValue({ data: { email, role: "ADMIN" } });
    interviewApi.get.mockImplementation(path => Promise.resolve({
        data: path === "/admin/testcases/pending"
            ? [{ id: 16, problemId: 11, problemTitle: "Pair With Target", submittedBy: email, input: "1", expectedOutput: "1" }]
            : [],
    }));
    interviewApi.put.mockResolvedValue({});
    open("/admin");
    const queue = await screen.findByRole("region", { name: "Pending test cases" });
    fireEvent.click(await within(queue).findByText("Pair With Target"));
    fireEvent.click(within(queue).getByRole("button", { name: "Approve", exact: true }));
    expect(interviewApi.put).not.toHaveBeenCalled();
    fireEvent.click(within(queue).getByRole("button", { name: "Confirm approval" }));
    await waitFor(() => expect(interviewApi.put).toHaveBeenCalledWith("/admin/testcases/16/approve"));
    expect(await within(queue).findByText("There are no test cases waiting for review.")).toBeVisible();
});

test("loads new suggestions when an admin returns to the moderation queue", async () => {
    api.get.mockResolvedValue({ data: { email, role: "ADMIN" } });
    interviewApi.get.mockResolvedValueOnce({ data: [] }).mockResolvedValueOnce({
        data: [{ id: 16, problemId: 11, problemTitle: "Two Sum", submittedBy: email, input: "1", expectedOutput: "1" }],
    });
    open("/admin");
    await screen.findByText("There are no test cases waiting for review.");
    fireEvent.click(screen.getByRole("button", { name: "Add problem", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Test-case requests" }));
    expect(await screen.findByText("Two Sum")).toBeVisible();
});

test("adds a problem without loading the catalog and keeps the draft when creation fails", async () => {
    api.get.mockResolvedValue({ data: { email, role: "ADMIN" } });
    interviewApi.post.mockRejectedValueOnce(new Error("Request failed"));
    interviewApi.post.mockResolvedValueOnce({ data: { id: 13, title: "Count Vowels" } });

    open("/admin");
    fireEvent.click(await screen.findByRole("button", { name: "Add problem" }));
    const form = screen.getByRole("region", { name: "Create a problem" });
    expect(screen.queryByRole("heading", { name: "Problem catalog" })).toBeNull();
    expect(interviewApi.get.mock.calls.map(([path]) => path)).toEqual(["/admin/testcases/pending"]);

    const submit = within(form).getByRole("button", { name: "Add problem" });
    fireEvent.click(submit);
    expect(within(form).getByRole("alert")).toHaveTextContent("Complete the required fields");
    expect(interviewApi.post).not.toHaveBeenCalled();

    enter("Title", "Count Vowels");
    enter("Topic", "Strings");
    enter("Problem statement", "Return the number of vowels.");
    enter("Sample input", "apple");
    enter("Sample output", "2");

    fireEvent.click(submit);
    expect(await within(form).findByText("Could not add the problem. Try again.")).toBeVisible();
    expect(within(form).getByLabelText("Title")).toHaveValue("Count Vowels");

    fireEvent.click(submit);
    expect(await within(form).findByText("Added Count Vowels.")).toBeVisible();
    expect(interviewApi.post).toHaveBeenLastCalledWith("/admin/problems", expect.objectContaining({
        title: "Count Vowels", topic: "Strings", difficulty: "EASY", sampleInput: "apple", sampleOutput: "2",
    }));
    expect(within(form).getByLabelText("Title")).toHaveValue("");
    expect(within(form).getByRole("link", { name: "Open problem to add grading cases" })).toHaveAttribute("href", "/problems/13");
});
