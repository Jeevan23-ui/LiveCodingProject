package com.Darshan.user_service.controller;

import com.Darshan.user_service.repository.LessonProgressRepository;
import java.time.Instant;
import java.util.List;
import com.Darshan.user_service.service.StagedLessons;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/user/lesson-progress")
public class LessonProgressController {

    private final LessonProgressRepository progress;

    public LessonProgressController(LessonProgressRepository progress) {
        this.progress = progress;
    }

    public record Entry(String technique, Instant lastOpened, boolean completed) {}

    @GetMapping
    public List<Entry> list(Authentication account) {
        return progress.findByUser_EmailOrderByLastOpenedDesc(account.getName()).stream()
                .map(row -> new Entry(row.getTechnique(), row.getLastOpened(), row.isCompleted()))
                .toList();
    }

    public enum Activity { OPENED, COMPLETED }

    @PutMapping("/{technique}/{activity}")
    public ResponseEntity<Void> record(Authentication account, @PathVariable String technique, @PathVariable Activity activity) {
        if (!StagedLessons.supports(technique)) {
            return ResponseEntity.notFound().build();
        }
        if (StagedLessons.supports(technique) && activity == Activity.COMPLETED) {
            return ResponseEntity.status(409).build();
        }
        progress.recordActivity(account.getName(), technique, activity == Activity.COMPLETED);
        return ResponseEntity.noContent().build();
    }
}
