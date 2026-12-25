package com.Darshan.interview_service.config;

import com.Darshan.interview_service.model.Problem;
import com.Darshan.interview_service.model.TestCase;
import com.Darshan.interview_service.repository.ProblemRepository;
import com.Darshan.interview_service.repository.TestCaseRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "demo.data.enabled", havingValue = "true")
public class DemoDataSeeder implements CommandLineRunner {
    private static final String TWO_SUM = "Two Sum";
    private static final String LEGACY_TWO_SUM = "Demo Two Sum";
    private final ProblemRepository problems;
    private final TestCaseRepository testCases;

    public DemoDataSeeder(ProblemRepository problems, TestCaseRepository testCases) {
        this.problems = problems;
        this.testCases = testCases;
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public void run(String... args) {
        seedTwoSum();
        seedScalar("Reverse String", "Strings", "Return the input text in reverse order.", true,
                new String[][]{{"tutor","rotut"},{"a","a"},{"ab cd","dc ba"}});
        seedScalar("Count Vowels", "Strings", "Count English vowels in the input, ignoring case. Return the count as text.", true,
                new String[][]{{"Code","2"},{"rhythm","0"},{"AEIOU","5"}});
        seedScalar("Fibonacci Number", "DP", "Return F(n), where F(0)=0 and F(1)=1. Input is between 0 and 30.", false,
                new String[][]{{"6","8"},{"0","0"},{"12","144"}});
        seedScalar("Factorial", "Recursion", "Return n factorial for an integer from 0 to 12 inclusive.", false,
                new String[][]{{"5","120"},{"0","1"},{"10","3628800"}});
        seedScalar("Climbing Stairs", "DP", "How many ways can you climb n steps using jumps of one or two? For zero steps count the empty path. Input is 0 to 30.", false,
                new String[][]{{"3","3"},{"0","1"},{"8","34"}});
        seedPracticeProblems();
        seedAdditionalProblems();
    }

    private void seedAdditionalProblems() {
        seedIntegerResult("Missing Number", "Arrays", "EASY", Input.ARRAY,
                "One number is missing from the numbers 0 through n. The input line contains the other n distinct numbers, in any order. Return the missing number. 1 ≤ n ≤ 10000. Example: 3 0 1 gives 2 because 2 is absent.",
                new String[][]{{"3 0 1","2"},{"1","0"},{"0","1"},{"0 1 2 3","4"},{"4 2 0 3","1"}});
        seedIntegerResult("Contains Duplicate", "HashSet", "EASY", Input.ARRAY,
                "Given 1 to 10000 space-separated integers from -10000 to 10000, return 1 if any value appears at least twice, otherwise return 0. Example: 1 2 1 returns 1 because 1 appears twice.",
                new String[][]{{"1 2 1","1"},{"7","0"},{"1 2 3","0"},{"-1 -1","1"},{"0 1 2 3 0","1"}});
        seedIntegerResult("Majority Element", "Arrays", "EASY", Input.ARRAY,
                "Given 1 to 10000 space-separated integers between -10000 and 10000, return the value that appears more than half the time. Such a value is guaranteed. Example: 2 1 2 returns 2 because it appears twice out of three.",
                new String[][]{{"2 1 2","2"},{"-3","-3"},{"1 1 2 2 2","2"},{"0 0","0"},{"4 5 5 4 5 5 4","5"}});
        seedIntegerResult("Maximum Single Trade Profit", "Arrays", "EASY", Input.ARRAY,
                "The input contains 1 to 10000 daily prices from 0 to 10000. Buy on one day and sell on a later day at most once. Return the largest profit, or 0 if no profitable trade exists. Example: 7 1 5 3 6 4 returns 5 by buying at 1 and selling at 6.",
                new String[][]{{"7 1 5 3 6 4","5"},{"9","0"},{"9 7 3","0"},{"1 9","8"},{"3 3 3","0"}});
        seedIntegerResult("Longest Distinct Substring", "Strings", "MEDIUM", Input.TEXT,
                "Given 1 to 10000 lowercase English letters on one line, return the length of the longest contiguous substring with no repeated letters. Example: abca returns 3 for abc.",
                new String[][]{{"abca","3"},{"aaaa","1"},{"a","1"},{"abcdef","6"},{"abba","2"}});
        seedIntegerResult("Count Zero Sum Subarrays", "HashMap", "MEDIUM", Input.ARRAY,
                "Given 1 to 10000 space-separated integers from -100 to 100, count the nonempty contiguous subarrays whose sum is zero. Example: 1 -1 1 returns 2, for the first two and the last two values.",
                new String[][]{{"1 -1 1","2"},{"0","1"},{"1 2 3","0"},{"0 0 0","6"},{"-2 2 0","3"}});
        seedIntegerResult("Minimum Jumps", "Arrays", "MEDIUM", Input.ARRAY,
                "Given 1 to 10000 nonnegative integers at most 10000, each value gives the maximum distance you may jump forward from that position. Start at index 0. Return the fewest jumps needed to reach the final index, or -1 if it is unreachable. Example: 2 3 1 1 4 returns 2 by jumping to index 1, then index 4.",
                new String[][]{{"2 3 1 1 4","2"},{"0","0"},{"0 1","-1"},{"1 0 1","-1"},{"5 0 0 0","1"}});
        seedIntegerResult("Trapped Rain Water", "Arrays", "HARD", Input.ARRAY,
                "Given 1 to 10000 nonnegative bar heights at most 10000, each of width 1, return the number of water units trapped after rain. Example: 2 0 2 returns 2 because the middle position holds two units.",
                new String[][]{{"2 0 2","2"},{"0","0"},{"1 2 3","0"},{"3 0 1 0 3","8"},{"4 2 0 3 2 5","9"}});
        seedIntegerResult("Longest Increasing Subsequence", "DP", "HARD", Input.ARRAY,
                "Given 1 to 10000 space-separated integers between -10000 and 10000, return the length of the longest strictly increasing subsequence. A subsequence keeps the original order but may skip values. Example: 3 1 2 5 returns 3 for 1 2 5. Aim for O(n log n) time.",
                new String[][]{{"3 1 2 5","3"},{"4","1"},{"4 4 4","1"},{"5 4 3 2","1"},{"-2 -1 0 1","4"}});
        seedIntegerResult("Maximum Product Subarray", "DP", "HARD", Input.ARRAY,
                "Given 1 to 100 space-separated integers between -5 and 5, return the largest product of a nonempty contiguous subarray. Every contiguous subarray product fits in a signed 32-bit integer. Example: 2 3 -2 4 returns 6 from 2 3.",
                new String[][]{{"2 3 -2 4","6"},{"-2","-2"},{"0 0","0"},{"-2 0 -1","0"},{"-2 3 -4","24"},{"1 -2 -3 0 4","6"}});
    }

    private void seedScalar(String title, String topic, String description, boolean text, String[][] cases) {
        if (problems.findAll().stream().anyMatch(p -> title.equalsIgnoreCase(p.getTitle()))) return;
        Problem p = new Problem();
        p.setTitle(title);
        p.setTopic(topic);
        p.setDifficulty("EASY");
        p.setDescription(description);
        p.setSampleInput(cases[0][0]);
        p.setSampleOutput(cases[0][1]);
        p.setFunctionSignature("def solve(value):");
        p.setDriverCode(text ? "print(solve(input()))" : "print(solve(int(input())))");
        String javaType = text ? "String" : "int";
        p.setStarterCodeJava("class Solution {\n    static " + javaType + " solve(" + javaType + " value) {\n        return " + (text ? "\"\"" : "0") + ";\n    }\n}");
        p.setDriverPrefixJava("import java.util.*;");
        p.setDriverSuffixJava("class Main { public static void main(String[] args) { Scanner s = new Scanner(System.in); System.out.println(Solution.solve(s." + (text ? "nextLine()" : "nextInt()") + ")); } }");
        String cppType = text ? "string" : "int";
        p.setStarterCodeCpp(cppType + " solve(" + cppType + " value) {\n    return {};\n}");
        p.setDriverPrefixCpp("#include <bits/stdc++.h>\nusing namespace std;");
        p.setDriverSuffixCpp(text ? "int main(){string s; getline(cin,s); cout << solve(s);}" : "int main(){int n; cin >> n; cout << solve(n);}");
        problems.save(p);
        for (int i = 0; i < cases.length; i++) addCase(p.getId(), cases[i][0], cases[i][1], i == 0);
    }

    private void seedPracticeProblems() {
        seedIntegerResult("Palindrome Check", "Strings", "EASY", Input.TEXT,
                "Given one line of 1 to 100 lowercase English letters, return 1 if it reads the same backward and 0 otherwise.",
                new String[][]{{"level","1"},{"abca","0"},{"x","1"},{"noon","1"}});
        seedIntegerResult("Reverse Digits", "Math", "EASY", Input.NUMBER,
                "Reverse the decimal digits of a nonnegative integer up to 100000000. Drop any leading zeros in the result.",
                new String[][]{{"1204","4021"},{"0","0"},{"100000000","1"},{"98765432","23456789"}});
        seedIntegerResult("Largest Array Value", "Arrays", "EASY", Input.ARRAY,
                "Given 1 to 100 space-separated integers between -10000 and 10000, return the largest value.",
                new String[][]{{"4 1 9 3","9"},{"-8 -2 -5","-2"},{"-7","-7"},{"6 6 6","6"}});
        seedIntegerResult("Count Even Values", "Arrays", "EASY", Input.ARRAY,
                "Given 1 to 100 space-separated integers between -10000 and 10000, return how many are divisible by two.",
                new String[][]{{"3 4 8 9","2"},{"-4 -3 0","2"},{"7","0"},{"2 2 2","3"}});
        seedIntegerResult("Digit Sum", "Math", "EASY", Input.NUMBER,
                "Return the sum of the decimal digits of a nonnegative integer up to 100000000.",
                new String[][]{{"507","12"},{"0","0"},{"100000000","1"},{"99999999","72"}});
        seedIntegerResult("First Unique Letter", "HashMap", "MEDIUM", Input.TEXT,
                "Given 1 to 10000 lowercase English letters on one line, return the zero-based index of the first letter appearing exactly once, or -1 if none exists.",
                new String[][]{{"aabbcdde","4"},{"aabb","-1"},{"z","0"},{"abac","1"}});
        seedIntegerResult("Distinct Values in Sorted Order", "Arrays", "MEDIUM", Input.ARRAY,
                "Given 1 to 10000 space-separated integers sorted in nondecreasing order, return the number of distinct values. Values are between -10000 and 10000. Aim for constant extra space.",
                new String[][]{{"1 1 2 4 4","3"},{"-5 -5 -5","1"},{"-2 0 1 2","4"},{"8","1"}});
        seedIntegerResult("Balanced Brackets", "Stack", "MEDIUM", Input.TEXT,
                "Given 1 to 10000 bracket characters from ()[]{}, return 1 if every opener is matched by the same type of closer in the correct nesting order. Otherwise return 0.",
                new String[][]{{"([]{})","1"},{"([)]","0"},{"]","0"},{"((()","0"},{"{}[]()","1"}});
        seedIntegerResult("Longest Binary Run", "Arrays", "MEDIUM", Input.ARRAY,
                "Given 1 to 10000 space-separated zeros and ones, return the longest contiguous run of ones possible after changing at most one zero to one.",
                new String[][]{{"1 0 1 1 0 1","4"},{"0 0 0","1"},{"1 1 1","3"},{"0 1 1","3"}});
        seedIntegerResult("Integer Square Root", "Binary Search", "MEDIUM", Input.NUMBER,
                "Given an integer from 0 to 1000000000, return the largest integer whose square is at most the input. Aim for logarithmic time.",
                new String[][]{{"27","5"},{"0","0"},{"49","7"},{"1000000000","31622"}});
        seedIntegerResult("Smallest Sorted Square", "Arrays", "MEDIUM", Input.ARRAY,
                "Given 1 to 10000 space-separated integers sorted in nondecreasing order, return the smallest square of any value. Values are between -10000 and 10000.",
                new String[][]{{"-9 -3 2 7","4"},{"-8 -4 -3","9"},{"0 0 2","0"},{"5","25"}});
        seedIntegerResult("Best Contiguous Score", "DP", "HARD", Input.ARRAY,
                "Given 1 to 100000 space-separated integers between -10000 and 10000, return the maximum sum of a nonempty contiguous segment. Aim for linear time.",
                new String[][]{{"-2 3 -1 4 -5","6"},{"-4 -2 -7","-2"},{"0","0"},{"3 -8 4 5","9"}});
        seedIntegerResult("Nonadjacent Rewards", "DP", "HARD", Input.ARRAY,
                "Given 1 to 100000 space-separated rewards from 0 to 10000, return the maximum total you can pick without choosing neighboring positions. Picking nothing earns zero. Aim for linear time.",
                new String[][]{{"2 7 9 3 1","12"},{"0 0 0","0"},{"7","7"},{"5 1 1 5","10"}});
        seedIntegerResult("Largest Skyline Rectangle", "Stack", "HARD", Input.ARRAY,
                "Given 1 to 100000 space-separated bar heights from 0 to 10000, return the largest rectangle area under consecutive bars of width one. Aim for linear time.",
                new String[][]{{"2 1 5 6 2 3","10"},{"2 2 2","6"},{"0 0","0"},{"1 2 3 4","6"},{"6","6"}});
    }

    private enum Input {
        TEXT("input()", "String", "input.nextLine()", "string", "getline(cin, value);"),
        NUMBER("int(input())", "int", "input.nextInt()", "int", "cin >> value;"),
        ARRAY("[int(part) for part in input().split()]", "int[]",
                "Arrays.stream(input.nextLine().trim().split(\"\\\\s+\")).mapToInt(Integer::parseInt).toArray()",
                "vector<int>", "int number; while (cin >> number) value.push_back(number);");

        final String pythonExpression;
        final String javaType;
        final String javaExpression;
        final String cppType;
        final String cppRead;

        Input(String pythonExpression, String javaType, String javaExpression, String cppType, String cppRead) {
            this.pythonExpression = pythonExpression;
            this.javaType = javaType;
            this.javaExpression = javaExpression;
            this.cppType = cppType;
            this.cppRead = cppRead;
        }
    }

    private void seedIntegerResult(String title, String topic, String difficulty, Input input, String description, String[][] cases) {
        if (problems.findAll().stream().anyMatch(problem -> title.equalsIgnoreCase(problem.getTitle()))) return;

        Problem problem = new Problem();
        problem.setTitle(title);
        problem.setTopic(topic);
        problem.setDifficulty(difficulty);
        problem.setDescription(description);
        problem.setSampleInput(cases[0][0]);
        problem.setSampleOutput(cases[0][1]);
        problem.setFunctionSignature("def solve(value):");
        problem.setReferenceSolutionPython(referenceSolution(title));
        problem.setDriverCode("print(solve(" + input.pythonExpression + "))");
        problem.setStarterCodeJava("""
                class Solution {
                    static int solve(%s value) {
                        return 0;
                    }
                }
                """.formatted(input.javaType));
        problem.setDriverPrefixJava("import java.util.*;");
        problem.setDriverSuffixJava("""
                class Main {
                    public static void main(String[] args) {
                        Scanner input = new Scanner(System.in);
                        System.out.println(Solution.solve(%s));
                    }
                }
                """.formatted(input.javaExpression));
        problem.setStarterCodeCpp("int solve(" + input.cppType + " value) {\n    return 0;\n}");
        problem.setDriverPrefixCpp("#include <bits/stdc++.h>\nusing namespace std;");
        problem.setDriverSuffixCpp("""
                int main() {
                    %s value;
                    %s
                    cout << solve(value) << '\\n';
                }
                """.formatted(input.cppType, input.cppRead));
        Problem saved = problems.save(problem);
        for (int index = 0; index < cases.length; index++) {
            addCase(saved.getId(), cases[index][0], cases[index][1], index == 0);
        }
    }

    private String referenceSolution(String title) {
        return switch (title) {
            case "Missing Number" -> """
                    def solve(value):
                        n = len(value)
                        return n * (n + 1) // 2 - sum(value)
                    """;
            case "Contains Duplicate" -> """
                    def solve(value):
                        return int(len(set(value)) != len(value))
                    """;
            case "Majority Element" -> """
                    def solve(value):
                        count = 0
                        candidate = None
                        for item in value:
                            if count == 0:
                                candidate = item
                            count += 1 if item == candidate else -1
                        return candidate
                    """;
            case "Maximum Single Trade Profit" -> """
                    def solve(value):
                        low = value[0]
                        profit = 0
                        for price in value:
                            profit = max(profit, price - low)
                            low = min(low, price)
                        return profit
                    """;
            case "Longest Distinct Substring" -> """
                    def solve(value):
                        positions = {}
                        left = 0
                        best = 0
                        for right, char in enumerate(value):
                            left = max(left, positions.get(char, -1) + 1)
                            positions[char] = right
                            best = max(best, right - left + 1)
                        return best
                    """;
            case "Count Zero Sum Subarrays" -> """
                    def solve(value):
                        counts = {0: 1}
                        total = 0
                        answer = 0
                        for item in value:
                            total += item
                            answer += counts.get(total, 0)
                            counts[total] = counts.get(total, 0) + 1
                        return answer
                    """;
            case "Minimum Jumps" -> """
                    def solve(value):
                        jumps = end = farthest = 0
                        for index in range(len(value) - 1):
                            farthest = max(farthest, index + value[index])
                            if index == end:
                                if farthest == end:
                                    return -1
                                jumps += 1
                                end = farthest
                        return jumps
                    """;
            case "Trapped Rain Water" -> """
                    def solve(value):
                        left, right = 0, len(value) - 1
                        left_max = right_max = total = 0
                        while left <= right:
                            if value[left] <= value[right]:
                                left_max = max(left_max, value[left])
                                total += left_max - value[left]
                                left += 1
                            else:
                                right_max = max(right_max, value[right])
                                total += right_max - value[right]
                                right -= 1
                        return total
                    """;
            case "Longest Increasing Subsequence" -> """
                    def solve(value):
                        from bisect import bisect_left
                        tails = []
                        for item in value:
                            index = bisect_left(tails, item)
                            if index == len(tails):
                                tails.append(item)
                            else:
                                tails[index] = item
                        return len(tails)
                    """;
            case "Maximum Product Subarray" -> """
                    def solve(value):
                        high = low = answer = value[0]
                        for item in value[1:]:
                            high, low = max(item, high * item, low * item), min(item, high * item, low * item)
                            answer = max(answer, high)
                        return answer
                    """;
            default -> null;
        };
    }

    private static final String TWO_SUM_JAVA_DRIVER = """
                class Main {
                    public static void main(String[] args) {
                        Scanner input = new Scanner(System.in);
                        String[] parts = input.nextLine().trim().split("\\\\s+");
                        int[] nums = new int[parts.length];
                        for (int i = 0; i < parts.length; i++) nums[i] = Integer.parseInt(parts[i]);
                        int target = Integer.parseInt(input.nextLine().trim());
                        System.out.println(Arrays.toString(Solution.twoSum(nums, target)).replace(" ", ""));
                    }
                }
                """;

    private void seedTwoSum() {
        var catalog = problems.findAll();
        var existing = catalog.stream().filter(p -> TWO_SUM.equalsIgnoreCase(p.getTitle())).findFirst()
                .or(() -> catalog.stream().filter(p -> LEGACY_TWO_SUM.equalsIgnoreCase(p.getTitle())).findFirst());
        if (existing.isPresent()) {
            Problem seeded = existing.get();
            boolean rename = LEGACY_TWO_SUM.equalsIgnoreCase(seeded.getTitle());
            String legacyDriver = TWO_SUM_JAVA_DRIVER.replace("\\\\s+", "\\s+");
            boolean repair = legacyDriver.equals(seeded.getDriverSuffixJava());
            if (rename) seeded.setTitle(TWO_SUM);
            if (repair) {
                seeded.setDriverSuffixJava(TWO_SUM_JAVA_DRIVER);
            }
            if (rename || repair) problems.save(seeded);
            return;
        }

        Problem problem = new Problem();
        problem.setTitle(TWO_SUM);
        problem.setDescription("Given integers on the first input line and a target on the second, return indices of two numbers whose sum is the target. Exactly one answer exists. Return indices in ascending order.");
        problem.setDifficulty("EASY");
        problem.setTopic("Arrays");
        problem.setSampleInput("2 7 11 15\n9");
        problem.setSampleOutput("[0,1]");
        problem.setFunctionSignature("def two_sum(nums, target):");
        problem.setDriverCode("""
                import json
                import sys
                lines = sys.stdin.read().strip().splitlines()
                nums = [int(x) for x in lines[0].split()]
                target = int(lines[1])
                print(json.dumps(two_sum(nums, target), separators=(',', ':')))
                """);
        problem.setStarterCodeJava("""
                class Solution {
                    static int[] twoSum(int[] nums, int target) {
                        // Return the two indices in ascending order.
                        return new int[0];
                    }
                }
                """);
        problem.setDriverPrefixJava("import java.util.*;");
        problem.setDriverSuffixJava(TWO_SUM_JAVA_DRIVER);
        problem.setStarterCodeCpp("""
                vector<int> twoSum(const vector<int>& nums, int target) {
                    // Return the two indices in ascending order.
                    return {};
                }
                """);
        problem.setDriverPrefixCpp("#include <bits/stdc++.h>\nusing namespace std;");
        problem.setDriverSuffixCpp("""
                int main() {
                    string line;
                    getline(cin, line);
                    istringstream values(line);
                    vector<int> nums;
                    int value;
                    while (values >> value) nums.push_back(value);
                    getline(cin, line);
                    int target = stoi(line);
                    vector<int> answer = twoSum(nums, target);
                    cout << "[";
                    for (size_t i = 0; i < answer.size(); i++) {
                        if (i) cout << ",";
                        cout << answer[i];
                    }
                    cout << "]" << endl;
                }
                """);
        problem = problems.save(problem);

        addCase(problem.getId(), "2 7 11 15\n9", "[0,1]", true);
        addCase(problem.getId(), "3 2 4\n6", "[1,2]", false);
        addCase(problem.getId(), "3 3\n6", "[0,1]", false);
    }

    private void addCase(Long problemId, String input, String expectedOutput, boolean sample) {
        TestCase testCase = new TestCase();
        testCase.setProblemId(problemId);
        testCase.setInput(input);
        testCase.setExpectedOutput(expectedOutput);
        testCase.setSample(sample);
        testCase.setStatus("APPROVED");
        testCase.setSubmittedBy("demo-seed");
        testCases.save(testCase);
    }
}
