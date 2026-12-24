# LiveCodingTutor · Phase 3 review

The Learn dashboard organises 30 existing problems into 13 techniques. Students can explore every technique and open its practice problems. Two Pointers, Hash Maps and Recursion also have published lessons.

## Curriculum and practice mapping

Each row includes problems that use the technique as a primary or secondary approach. Prerequisites suggest a learning sequence. Students can enter at any point.

| Path | Technique | Suggested prerequisites | Related practice problems |
| --- | --- | --- | --- |
| Foundations | Traversal and counting | Start here | Reverse String, Count Vowels, Factorial, Fibonacci Number, Reverse Digits, Largest Array Value, Count Even Values, Digit Sum, First Unique Letter, Maximum Single Trade Profit |
| Foundations | Working with strings | Traversal and counting | Reverse String, Count Vowels, Palindrome Check, First Unique Letter, Balanced Brackets, Longest Distinct Substring |
| Foundations | Hash sets | Traversal and counting | Contains Duplicate |
| Foundations | **Hash maps** | Traversal and counting, Hash sets | Demo Two Sum, First Unique Letter, Longest Distinct Substring, Count Zero Sum Subarrays |
| Foundations | Integer arithmetic | Traversal and counting | Reverse Digits, Digit Sum, Integer Square Root, Missing Number |
| Problem-solving patterns | **Two pointers** | Traversal and counting, Working with strings | Palindrome Check, Distinct Values in Sorted Order, Longest Binary Run, Trapped Rain Water |
| Problem-solving patterns | Binary search | Traversal and counting | Integer Square Root, Smallest Sorted Square, Longest Increasing Subsequence |
| Problem-solving patterns | Sliding windows | Two pointers | Longest Binary Run, Longest Distinct Substring |
| Problem-solving patterns | Prefix sums | Traversal and counting, Integer arithmetic | Best Contiguous Score, Count Zero Sum Subarrays |
| Problem-solving patterns | Stacks | Traversal and counting | Balanced Brackets, Largest Skyline Rectangle |
| Advanced problem-solving | **Recursion** | Traversal and counting | Factorial, Climbing Stairs |
| Advanced problem-solving | Greedy choices | Traversal and counting | Majority Element, Maximum Single Trade Profit, Minimum Jumps |
| Advanced problem-solving | Dynamic programming | Recursion | Fibonacci Number, Climbing Stairs, Best Contiguous Score, Nonadjacent Rewards, Longest Increasing Subsequence, Maximum Product Subarray |

The Phase 2 catalogue has no primary or secondary queue, backtracking or sorting exercise. Those subjects can join the curriculum when there is an exercise that teaches them.

## Student experience

- The hero offers Two Pointers as the first published beginner lesson. Returning students resume their most recently opened unfinished lesson. Once all published lessons are complete, the hero offers review.
- The progress bar counts published lessons. Opening a lesson records a start. A correct answer completes Two Pointers or Recursion. Both Python checks must pass to complete Hash Maps. Reopening a completed lesson preserves its completion.
- Each card has a technique-specific icon, difficulty, availability and an expandable list of practice links. Planned lessons allow independent practice today. Progress and catalogue errors have separate retry controls.
- A transparent 40 KB workbook illustration uses the existing ivory, lavender and purple palette. The hero, progress summary and curriculum share the signed-in page width.

## Architecture and files

| Responsibility | Files |
| --- | --- |
| Curriculum order, prerequisites, Phase 2 tag matching and recommendations | `src/learn/curriculum.js` |
| Learn dashboard, technique cards, icons, layout and hero asset | `src/pages/LearnDashboard.jsx`, `src/learn/TechniqueIcon.jsx`, `src/learn.css`, `src/assets/learn-workbook.webp` |
| Authored lesson blocks, renderer, existing lesson routes and exercise completion | `src/practiceLessons.js`, `src/learn/LessonBlocks.jsx`, `src/pages/PracticeLessons.jsx`, `src/components/HashMapExercise.jsx` |
| Account-scoped progress API and persistence | `src/learn/progress.js`, UserService's `controller/LessonProgressController.java`, `model/LessonProgress.java`, `repository/LessonProgressRepository.java` |
| Regression and browser checks | `src/learn/curriculum.test.js`, `src/portal.test.jsx`, `scripts/verify_workflow.py`, `scripts/verify_learn.py` |

The curriculum derives exercise relationships from `src/practicePaths.json`. It matches normalised catalogue titles to the live problem IDs provided by InterviewService, including the legacy “Demo Two Sum” title. A renamed problem needs a corresponding Phase 2 mapping update.

Lesson content is an ordered list of typed blocks. Each published lesson names the assessment block that records completion. New walkthroughs, visualisations and guided exercises can register a renderer and reuse the route, card and progress machinery. Publishing a lesson also requires enabling its stable ID in UserService.

UserService uses the authenticated account to read and write a single MySQL record per student and technique. An atomic upsert preserves completion across retries and concurrent opens. The existing Hibernate schema update creates the additive `lesson_progress` table at startup. No problem reseed is required. Historical lesson visits predate tracking and cannot be backfilled from coding submissions.

## Verification and screenshots

The frontend suite covers the three original lessons, saved progress, retry behaviour and all 30 catalogue mappings. The isolated MySQL workflow checks persistence across sign-in, account isolation, replay, unpublished lessons and the signed-out response. It also exercises existing résumé, problem-access and submission-service paths. The runner-offline integration uses the existing unavailable-runner test. Hash Maps verdict handling uses controlled responses in the frontend suite.

Browser captures use the production web build with authenticated services backed by a disposable database, at 100% zoom. The desktop light image shows a new student. The other images show the same student after completing Two Pointers.

[Desktop light](../ui-verification/learn-desktop.png) · [Desktop dark](../ui-verification/learn-desktop-dark.png) · [Phone light](../ui-verification/learn-mobile.png) · [Phone dark](../ui-verification/learn-mobile-dark.png)

## Run and review

```powershell
docker compose up --build -d --no-deps user-service web
npm.cmd test -- --watchAll=false --runInBand --silent
npm.cmd run build
```

For the isolated browser and service checks, package both Java services first. Use the existing workflow's MySQL and Python prerequisites, install Playwright for the check environment, and point `PLAYWRIGHT_CHROMIUM_EXECUTABLE` at an installed Chromium browser if needed.

```powershell
python scripts/verify_workflow.py --judge-offline --learn-screenshots ui-verification
```

Earlier phases have uncommitted and untracked files in this checkout. Review their baseline before staging a Phase 3 commit.

```powershell
git status --short
git add -- src/learn src/learn.css src/pages/LearnDashboard.jsx src/pages/PracticeLessons.jsx src/practiceLessons.js src/components/HashMapExercise.jsx src/assets/learn-workbook.webp src/portal.test.jsx
git add -- ':(glob)UserService/src/main/java/**/LessonProgress*.java' scripts/verify_workflow.py scripts/verify_learn.py docs/phase-3-learn.md ':(glob)ui-verification/learn-*.png'
git diff --cached --stat
git diff --cached
git commit -m "Build the Learn curriculum and persist lesson progress"
```
