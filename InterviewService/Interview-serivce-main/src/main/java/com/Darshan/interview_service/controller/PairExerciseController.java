package com.Darshan.interview_service.controller;

import com.Darshan.interview_service.service.CodeRunnerService;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.io.IOException;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.ObjectMapper;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClientException;

@RestController
@RequestMapping("/api/submissions/lesson")
public class PairExerciseController {
    private final CodeRunnerService judge;


    record Example(String input, String expected, String feedback) {}
    static final List<Example> CASES = List.of(
            new Example("[[1,2,4,7],7]", "3", "When the ends fit, count every partner between them."),
            new Example("[[0,2,4],4]", "1", "A sum equal to the limit is outside the strict bound."),
            new Example("[[],8]", "0", "A pair needs two different positions."),
            new Example("[[3],9]", "0", "A value cannot pair with its own index."),
            new Example("[[2,2,2,2],5]", "6", "Equal values at different positions form distinct index pairs."),
            new Example("[[-5,-2,0,3],0]", "4", "Compare the signed sum before moving either end."));
    static final String DRIVER = """
            import json
            for case in json.loads(input()):
                print(count_below(*case))
            """;
    public record Grade(int passed, int total, String feedback) {}

    record Suite(List<Example> cases, String driver) {}
    private final Map<String, Suite> suites;

    public PairExerciseController(CodeRunnerService judge, ObjectMapper mapper) throws IOException {
        this.judge = judge;
        Map<String, Suite> loaded = new HashMap<>();
        loaded.put("two-pointers", new Suite(CASES, DRIVER));
        for (String id : List.of("traversal", "strings", "arithmetic", "hash-sets", "hash-maps", "stacks", "binary-search", "sliding-window", "prefix-sum", "recursion", "greedy", "dynamic-programming")) {
            var resource = new ClassPathResource("lessons/" + id + ".json");
            try (var input = resource.getInputStream()) {
                var config = mapper.readTree(input);
                List<Example> cases = new ArrayList<>();
                for (var item : config.required("cases")) {
                    cases.add(new Example(item.required("args").toString(), item.required("expected").toString(),
                            item.required("feedback").asText()));
                }
                String driver = """
                        import json
                        for case in json.loads(input()):
                            print(json.dumps(%s(*case), ensure_ascii=False))
                        """.formatted(config.required("function").asText());
                loaded.put(id, new Suite(List.copyOf(cases), driver));
            }
        }
        suites = Map.copyOf(loaded);
    }

    @PostMapping("/{id}")
    public ResponseEntity<?> run(@PathVariable String id, @RequestBody SubmissionController.LessonCode request) {
        Suite suite = suites.get(id);
        if (suite == null) return ResponseEntity.notFound().build();
        List<Example> cases = suite.cases();
        if (request.code() == null || request.code().isBlank() || request.code().length() > 8000) {
            return ResponseEntity.badRequest().build();
        }
        String inputs = "[" + String.join(",", cases.stream().map(Example::input).toList()) + "]";
        try {
            var result = judge.submitAndWait(request.code() + "\n\n" + suite.driver(), "python", inputs);
            if (!"Accepted".equals(result.path("status").path("description").asText())) {
                return ResponseEntity.ok(new Grade(0, cases.size(), "Execution stopped. Check indentation, the function name and that your function handles each allowed input."));
            }
            String output = new String(Base64.getDecoder().decode(result.path("stdout").asText("")), StandardCharsets.UTF_8);
            List<String> lines = output.lines().toList();
            if (lines.size() != cases.size()) return ResponseEntity.ok(new Grade(0, cases.size(), "Return one result from the function. Remove extra print statements."));
            int passed = 0;
            String feedback = "";
            for (int i = 0; i < cases.size(); i++) {
                Example test = cases.get(i);
                if (test.expected().equals(lines.get(i).trim())) passed++;
                else if (feedback.isEmpty()) feedback = test.feedback();
            }
            return ResponseEntity.ok(new Grade(passed, cases.size(), feedback.isEmpty() ? "All exercise checks passed." : feedback));
        } catch (RestClientException | IllegalArgumentException error) {
            return ResponseEntity.status(503).build();
        }
    }
}
