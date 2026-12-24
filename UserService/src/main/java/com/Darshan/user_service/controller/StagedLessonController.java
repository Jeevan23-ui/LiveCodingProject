package com.Darshan.user_service.controller;

import com.Darshan.user_service.service.StagedLessons;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/user/lessons/{id}")
public class StagedLessonController {
    private final StagedLessons lessons;
    private final RestClient interview;

    public StagedLessonController(StagedLessons lessons,
            @Value("${LESSON_INTERVIEW_URL:http://localhost:8081}") String url) {
        this.lessons = lessons;
        var transport = new SimpleClientHttpRequestFactory();
        transport.setConnectTimeout(4000);
        transport.setReadTimeout(45000);
        interview = RestClient.builder().baseUrl(url).requestFactory(transport).build();
    }

    @PostMapping("/action")
    public StagedLessons.Reply action(Authentication user, @PathVariable String id,
                                      @RequestBody StagedLessons.Command command) {
        return lessons.act(user.getName(), id, command);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Void> invalidAction(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).build();
    }

    public record Exercise(String code) {}
    public record Grade(int passed, int total, String feedback) {}

    @PostMapping("/exercise")
    public ResponseEntity<?> exercise(Authentication user, @PathVariable String id,
            @RequestHeader(HttpHeaders.AUTHORIZATION) String bearer, @RequestBody Exercise draft) {
        if (!StagedLessons.supports(id)) return ResponseEntity.notFound().build();
        if (draft.code() == null || draft.code().isBlank() || draft.code().length() > 8000) {
            return ResponseEntity.badRequest().build();
        }
        // Only a server-to-server grader result can award exercise credit.
        try {
            Grade grade = interview.post().uri("/api/submissions/lesson/{id}", id)
                    .header(HttpHeaders.AUTHORIZATION, bearer).contentType(MediaType.APPLICATION_JSON)
                    .body(draft).retrieve().body(Grade.class);
            if (grade == null || grade.total() < 1 || grade.passed() < 0 || grade.passed() > grade.total()) {
                return ResponseEntity.status(503).build();
            }
            return ResponseEntity.ok(lessons.recordExercise(user.getName(), id, grade.passed(), grade.total(), grade.feedback()));
        } catch (RestClientException unavailable) {
            return ResponseEntity.status(503).body("The code runner is unavailable. Try again.");
        }
    }
}
