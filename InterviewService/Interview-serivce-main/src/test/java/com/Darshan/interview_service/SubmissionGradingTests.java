package com.Darshan.interview_service;

import com.Darshan.interview_service.controller.SubmissionController;
import com.Darshan.interview_service.dto.SubmissionRequest;
import com.Darshan.interview_service.model.*;
import com.Darshan.interview_service.repository.*;
import com.Darshan.interview_service.service.CodeRunnerService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Optional;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SubmissionGradingTests {
    @Mock ProblemRepository problems;
    @Mock SubmissionRepository submissions;
    @Mock TestCaseRepository cases;
    @Mock CodeRunnerService judge;
    @Mock Authentication student;
    @InjectMocks SubmissionController controller;

    private SubmissionRequest request() {
        Problem problem = new Problem();
        problem.setId(1L);
        problem.setSampleInput("abc");
        problem.setSampleOutput("cba");
        when(problems.findById(1L)).thenReturn(Optional.of(problem));
        SubmissionRequest request = new SubmissionRequest();
        request.setProblemId(1L);
        request.setLanguage("python");
        request.setCode("print(input()[::-1])");
        return request;
    }

    @Test void publicOnlySuiteCannotAwardCredit() throws Exception {
        TestCase sample = new TestCase();
        sample.setSample(true);
        when(cases.findByProblemIdAndStatus(1L, "APPROVED")).thenReturn(List.of(sample));
        assertEquals(409, controller.submit(request(), student, false).getStatusCode().value());
        verifyNoInteractions(judge, submissions);
    }

    @Test void sampleUsesPublicInputAndNeverCreatesAnAttempt() throws Exception {
        var result = new ObjectMapper().readTree("""
            {"status":{"description":"Accepted"},"stdout":"Y2Jh"}
            """);
        when(judge.submitAndWait(anyString(), eq("python"), eq("abc"))).thenReturn(result);
        var response = controller.submit(request(), student, true);
        assertEquals("ACCEPTED", ((Submission) response.getBody()).getVerdict());
        verifyNoInteractions(cases, submissions);
    }

    @Test void lessonChecksNewAndExistingKeysWithoutRecordingAnAttempt() {
        String code = "def update_count(counts, letter):\n    counts[letter] = 1";
        var mapper = new ObjectMapper();
        String output = Base64.getEncoder().encodeToString("{\"A\":1,\"B\":1}\n".getBytes(StandardCharsets.UTF_8));
        var result = mapper.readTree("""
                {"status":{"description":"Accepted"},"stdout":"%s"}
                """.formatted(output));
        when(judge.submitAndWait(startsWith(code), eq("python"), eq("[{\"A\":1},\"B\"]"))).thenReturn(result);
        when(judge.submitAndWait(startsWith(code), eq("python"), eq("[{\"A\":1,\"B\":1},\"B\"]"))).thenReturn(result);

        var response = controller.runHashMapLesson(new SubmissionController.LessonCode(code));
        assertEquals(200, response.getStatusCode().value());
        assertEquals(List.of(
                new SubmissionController.LessonResult("new-letter", "Accepted", "{\"A\":1,\"B\":1}"),
                new SubmissionController.LessonResult("existing-letter", "Wrong answer", "{\"A\":1,\"B\":1}")
        ), response.getBody());
        verifyNoInteractions(problems, cases, submissions);
    }
}
