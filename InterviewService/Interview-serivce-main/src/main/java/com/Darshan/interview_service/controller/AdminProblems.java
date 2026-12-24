package com.Darshan.interview_service.controller;

import com.Darshan.interview_service.dto.ProblemRequest;
import com.Darshan.interview_service.model.Problem;
import com.Darshan.interview_service.repository.ProblemRepository;
import com.Darshan.interview_service.model.TestCase;
import com.Darshan.interview_service.repository.TestCaseRepository;
import org.springframework.transaction.annotation.Transactional;
import java.util.Objects;
import org.springframework.beans.BeanUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/problems")
public class AdminProblems {
    private final ProblemRepository problems;
    private final TestCaseRepository cases;

    public AdminProblems(ProblemRepository problems, TestCaseRepository cases) {
        this.problems = problems;
        this.cases = cases;
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProblemRequest> read(@PathVariable Long id) {
        return problems.findById(id).map(problem -> {
            ProblemRequest form = new ProblemRequest();
            BeanUtils.copyProperties(problem, form);
            return ResponseEntity.ok(form);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @Transactional
    @PostMapping
    public ResponseEntity<?> create(@RequestBody ProblemRequest form) { return save(new Problem(), form); }

    @Transactional
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody ProblemRequest form) {
        Problem problem = problems.findById(id).orElse(null);
        return problem == null ? ResponseEntity.notFound().build() : save(problem, form);
    }

    private ResponseEntity<?> save(Problem problem, ProblemRequest form) {
        if (java.util.stream.Stream.of(form.getTitle(), form.getTopic(), form.getDifficulty(), form.getDescription(),
                form.getSampleInput(), form.getSampleOutput()).anyMatch(value -> value == null || value.isBlank())) {
            return ResponseEntity.badRequest().body("Complete the problem statement and sample.");
        }
        TestCase sample = problem.getId() == null ? new TestCase()
                : cases.findByProblemIdAndStatus(problem.getId(), "APPROVED").stream()
                .filter(test -> test.isSample() && Objects.equals(test.getInput(), problem.getSampleInput())
                        && Objects.equals(test.getExpectedOutput(), problem.getSampleOutput()))
                .findFirst().orElseGet(TestCase::new);
        BeanUtils.copyProperties(form, problem);
        problems.save(problem);
        sample.setProblemId(problem.getId());
        sample.setInput(form.getSampleInput());
        sample.setExpectedOutput(form.getSampleOutput());
        sample.setSample(true);
        sample.setStatus("APPROVED");
        if (sample.getSubmittedBy() == null) sample.setSubmittedBy("admin");
        cases.save(sample);
        return ResponseEntity.ok(problem);
    }
}
