package com.Darshan.interview_service;

import com.Darshan.interview_service.config.DemoDataSeeder;
import com.Darshan.interview_service.model.Problem;
import com.Darshan.interview_service.model.TestCase;
import com.Darshan.interview_service.repository.ProblemRepository;
import com.Darshan.interview_service.repository.TestCaseRepository;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class DemoDataSeederTests {
    @Test
    void seedsThirtyProblemsOnceWithPublicSamplesAndApprovedHiddenCases() {
        var repository = mock(ProblemRepository.class);
        var caseRepository = mock(TestCaseRepository.class);
        List<Problem> problems = new ArrayList<>();
        List<TestCase> cases = new ArrayList<>();
        when(repository.findAll()).thenReturn(problems);
        when(repository.save(any(Problem.class))).thenAnswer(call -> {
            Problem problem = call.getArgument(0);
            if (problem.getId() == null) {
                problem.setId((long) problems.size() + 1);
                problems.add(problem);
            }
            return problem;
        });
        when(caseRepository.save(any(TestCase.class))).thenAnswer(call -> {
            TestCase testCase = call.getArgument(0);
            cases.add(testCase);
            return testCase;
        });

        var seeder = new DemoDataSeeder(repository, caseRepository);
        seeder.run();
        Problem twoSum = problems.getFirst();
        assertEquals("Two Sum", twoSum.getTitle());
        Long twoSumId = twoSum.getId();
        int seedCaseCount = cases.size();
        twoSum.setTitle("Demo Two Sum");
        seeder.run();
        seeder.run();

        assertEquals("Two Sum", twoSum.getTitle());
        assertEquals(twoSumId, twoSum.getId());
        assertEquals(seedCaseCount, cases.size());
        assertEquals(30, problems.size());
        assertEquals(30, problems.stream().map(Problem::getTitle).distinct().count());
        assertEquals(4, problems.subList(20, 30).stream().filter(problem -> "EASY".equals(problem.getDifficulty())).count());
        assertEquals(3, problems.subList(20, 30).stream().filter(problem -> "MEDIUM".equals(problem.getDifficulty())).count());
        assertEquals(3, problems.subList(20, 30).stream().filter(problem -> "HARD".equals(problem.getDifficulty())).count());
        assertTrue(problems.subList(20, 30).stream().allMatch(problem -> problem.getReferenceSolutionPython() != null));
        assertTrue(problems.stream().anyMatch(problem -> "HARD".equals(problem.getDifficulty())));
        for (Problem problem : problems) {
            var matching = cases.stream().filter(testCase -> problem.getId().equals(testCase.getProblemId())).toList();
            var samples = matching.stream().filter(TestCase::isSample).toList();
            assertEquals(1, samples.size(), problem.getTitle());
            assertEquals(problem.getSampleInput(), samples.getFirst().getInput());
            assertEquals(problem.getSampleOutput(), samples.getFirst().getExpectedOutput());
            assertTrue(matching.size() >= 3, problem.getTitle());
            assertTrue(matching.stream().allMatch(testCase -> "APPROVED".equals(testCase.getStatus())));
            assertFalse(problem.getDriverCode().isBlank());
            assertFalse(problem.getDriverSuffixJava().isBlank());
            assertFalse(problem.getDriverSuffixCpp().isBlank());
        }
    }
}
