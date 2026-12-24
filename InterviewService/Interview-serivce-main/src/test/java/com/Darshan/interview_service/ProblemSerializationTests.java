package com.Darshan.interview_service;

import com.Darshan.interview_service.model.Problem;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;

class ProblemSerializationTests {
    @Test
    void publicProblemJsonKeepsStarterButHidesJudgeData() {
        Problem problem = new Problem();
        problem.setTitle("Two Sum");
        problem.setFunctionSignature("def two_sum(nums, target):");
        problem.setDriverCode("SECRET_DRIVER");
        problem.setReferenceSolutionPython("SECRET_SOLUTION");
        problem.setStarterCodeJava("class Solution {}");

        String json = new ObjectMapper().writeValueAsString(problem);

        assertTrue(json.contains("functionSignature"));
        assertTrue(json.contains("starterCodeJava"));
        assertFalse(json.contains("SECRET_DRIVER"));
        assertFalse(json.contains("SECRET_SOLUTION"));
    }
}
