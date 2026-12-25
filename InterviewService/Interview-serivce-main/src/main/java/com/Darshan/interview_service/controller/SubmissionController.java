package com.Darshan.interview_service.controller;

import com.Darshan.interview_service.dto.SubmissionRequest;
import com.Darshan.interview_service.model.Problem;
import com.Darshan.interview_service.model.Submission;
import com.Darshan.interview_service.model.TestCase;
import com.Darshan.interview_service.repository.ProblemRepository;
import com.Darshan.interview_service.repository.SubmissionRepository;
import com.Darshan.interview_service.repository.TestCaseRepository;
import com.Darshan.interview_service.service.CodeRunnerService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/submissions")
public class SubmissionController {
    private static final String HASH_MAP_DRIVER = """
            import json
            counts, letter = json.loads(input())
            update_count(counts, letter)
            print(json.dumps(counts, sort_keys=True, separators=(",", ":")))
            """;
    private static final List<LessonCase> HASH_MAP_CASES = List.of(
            new LessonCase("new-letter", "[{\"A\":1},\"B\"]", "{\"A\":1,\"B\":1}"),
            new LessonCase("existing-letter", "[{\"A\":1,\"B\":1},\"B\"]", "{\"A\":1,\"B\":2}"));

    private record LessonCase(String id, String input, String expected) {}
    public record LessonCode(String code) {}
    public record LessonResult(String id, String verdict, String output) {}

    @Autowired private ProblemRepository problemRepository;
    @Autowired private SubmissionRepository submissionRepository;
    @Autowired private CodeRunnerService codeRunnerService;
    @Autowired private TestCaseRepository testCaseRepository;

    @ExceptionHandler(org.springframework.web.client.RestClientException.class)
    public ResponseEntity<String> judgeUnavailable() {
        return ResponseEntity.status(503).body("The code runner is unavailable. Please try submitting again later.");
    }

    @PostMapping("/lesson/hash-map")
    public ResponseEntity<?> runHashMapLesson(@RequestBody LessonCode request) {
        if (request.code() == null || request.code().isBlank() || request.code().length() > 8000) {
            return ResponseEntity.badRequest().body("Enter Python code up to 8,000 characters.");
        }

        String program = request.code() + "\n\n" + HASH_MAP_DRIVER;
        List<LessonResult> checks = HASH_MAP_CASES.stream().map(test -> {
            JsonNode result = codeRunnerService.submitAndWait(program, "python", test.input());
            String status = result.path("status").path("description").asText();
            if (!"Accepted".equals(status)) {
                String error = firstNonBlank(decodeField(result, "compile_output"),
                        decodeField(result, "stderr"), decodeField(result, "message"));
                return new LessonResult(test.id(), status, truncate(error.strip(), 800));
            }
            String output = decodeField(result, "stdout").stripTrailing();
            String verdict = test.expected().equals(output) ? "Accepted" : "Wrong answer";
            return new LessonResult(test.id(), verdict, truncate(output, 800));
        }).toList();
        return ResponseEntity.ok(checks);
    }

    @PostMapping
    public ResponseEntity<?> submit(@RequestBody SubmissionRequest req, Authentication authentication,
                                    @RequestParam(defaultValue = "false") boolean sampleOnly) throws Exception {
        if (req.getProblemId() == null || req.getLanguage() == null || req.getCode() == null
                || req.getCode().isBlank() || req.getCode().length() > 65535) {
            return ResponseEntity.badRequest().body("Provide a problem, language and solution of up to 65,535 characters.");
        }
        String lang = req.getLanguage().toLowerCase(java.util.Locale.ROOT);
        if (!List.of("python", "cpp", "java", "c", "javascript").contains(lang)) {
            return ResponseEntity.badRequest().body("Unsupported submission language.");
        }
        Problem problem = problemRepository.findById(req.getProblemId()).orElse(null);
        if (problem == null) return ResponseEntity.notFound().build();

        List<TestCase> testCases;
        if (sampleOnly) {
            if (problem.getSampleInput() == null || problem.getSampleOutput() == null) {
                return ResponseEntity.status(409).body("This problem has no public sample yet.");
            }
            TestCase sample = new TestCase();
            sample.setSample(true);
            sample.setInput(problem.getSampleInput());
            sample.setExpectedOutput(problem.getSampleOutput());
            testCases = List.of(sample);
        } else {
            testCases = testCaseRepository.findByProblemIdAndStatus(problem.getId(), "APPROVED");
            if (testCases.stream().allMatch(TestCase::isSample)) {
                return ResponseEntity.status(409).body("Grading opens when an admin approves a hidden test. You can run the sample now.");
            }
        }

        // Join the student's code with the hidden driver code for the chosen language

        String codeToRun = req.getCode();

        if (lang.equals("python") && notBlank(problem.getDriverCode())) {
            codeToRun = req.getCode() + "\n\n" + problem.getDriverCode();
        } else if (lang.equals("java") && notBlank(problem.getDriverSuffixJava())) {
            String prefix = problem.getDriverPrefixJava() != null ? problem.getDriverPrefixJava() : "";
            codeToRun = prefix + "\n" + req.getCode() + "\n\n" + problem.getDriverSuffixJava();
        } else if (lang.equals("cpp") && notBlank(problem.getDriverSuffixCpp())) {
            String prefix = problem.getDriverPrefixCpp() != null ? problem.getDriverPrefixCpp() : "";
            codeToRun = prefix + "\n" + req.getCode() + "\n\n" + problem.getDriverSuffixCpp();
        }

        String finalVerdict = "ACCEPTED";
        String combinedOutput = "";
        int passedCount = 0;
        boolean errorShown = false;
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(120);

        for (int i = 0; i < testCases.size(); i++) {
            if (System.nanoTime() - deadline >= 0) return judgeUnavailable();
            TestCase tc = testCases.get(i);

            JsonNode result = codeRunnerService.submitAndWait(codeToRun, req.getLanguage(), tc.getInput());
            String statusDescription = result.get("status").get("description").asText();
            String actualOutput = decodeField(result, "stdout");

            boolean passed;
            String caseVerdict;
            if (!"Accepted".equals(statusDescription)) {
                caseVerdict = statusDescription.toUpperCase().replace(" ", "_");
                passed = false;
            } else if (normalize(actualOutput).equals(normalize(tc.getExpectedOutput()))) {
                caseVerdict = "ACCEPTED";
                passed = true;
            } else {
                caseVerdict = "WRONG_ANSWER";
                passed = false;
            }

            combinedOutput += "Test " + (i + 1) + ": " + caseVerdict + (tc.isSample() ? " | Output: " + truncate(actualOutput.trim(), 800) : " (hidden case)") + "\n";

            // Show the real error message once (compile error, crash message, and so on)
            if (tc.isSample() && !"Accepted".equals(statusDescription) && !errorShown) {
                String errorText = firstNonBlank(
                        decodeField(result, "compile_output"),
                        decodeField(result, "stderr"),
                        decodeField(result, "message"));
                if (!errorText.isBlank()) {
                    combinedOutput += "Error message:\n" + truncate(errorText.trim(), 800) + "\n";
                    errorShown = true;
                }
            }

            if (passed) {
                passedCount++;
            } else if (finalVerdict.equals("ACCEPTED")) {
                // The first failure becomes the overall verdict
                finalVerdict = caseVerdict;
            }

            // A compile error will fail every test the same way, so stop early
            if (caseVerdict.startsWith("COMPILATION")) {
                break;
            }
        }

        // Only ACCEPTED if every test case passed
        if (passedCount < testCases.size() && finalVerdict.equals("ACCEPTED")) {
            finalVerdict = "WRONG_ANSWER";
        }

        combinedOutput += "\nPassed " + passedCount + "/" + testCases.size() + " test cases.";

        Submission submission = new Submission();
        submission.setUserEmail(authentication.getName());
        submission.setProblemId(problem.getId());
        submission.setTopic(problem.getTopic());
        submission.setCode(req.getCode());
        submission.setLanguage(req.getLanguage());
        submission.setVerdict(finalVerdict);
        submission.setOutput(combinedOutput);
        if (!sampleOnly) submissionRepository.save(submission);

        return ResponseEntity.ok(submission);
    }

    @GetMapping("/analytics")
    public ResponseEntity<?> getAnalytics(Authentication authentication) {
        String email = authentication.getName();
        List<SubmissionRepository.TopicStats> stats = submissionRepository.getTopicStatsForUser(email);
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/user/{email}")
    public ResponseEntity<?> getUserSubmissions(@PathVariable String email, Authentication authentication) {
        if (!email.equalsIgnoreCase(authentication.getName())) {
            return ResponseEntity.status(403).body("You can only view your own submissions");
        }
        return ResponseEntity.ok(submissionRepository.findByUserEmail(email));
    }

    private String normalize(String s) {
        String value = s.stripTrailing();
        if (value.trim().matches("\\[\\s*-?\\d+(\\s*,\\s*-?\\d+)*\\s*\\]")) {
            return value.replaceAll("\\s+", "");
        }
        return value;
    }

    private boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    // Judge0 sends text fields base64-encoded; this turns one back into plain text
    private String decodeField(JsonNode result, String field) {
        if (result.has(field) && !result.get(field).isNull()) {
            String raw = result.get(field).asText();
            try {
                return new String(Base64.getMimeDecoder().decode(raw), StandardCharsets.UTF_8);
            } catch (IllegalArgumentException e) {
                return raw;
            }
        }
        return "";
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v;
            }
        }
        return "";
    }

    private String truncate(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max) + "...";
    }
}
