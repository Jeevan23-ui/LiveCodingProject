package com.Darshan.user_service.service;

import com.Darshan.user_service.model.LessonProgress;
import com.Darshan.user_service.repository.LessonProgressRepository;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class StagedLessons {
    record Check(List<Integer> key, int minimum) {}
    record Spec(List<String> stages, Map<String, Check> checks, Set<String> required) {}
    private static Spec course(Integer... answers) {
        List<Integer> key = List.of(answers);
        return new Spec(List.of("concept", "pattern", "trace", "walkthrough", "exercise", "assessment", "practice", "finish"),
                Map.of("concept", new Check(key.subList(0, 1), 1), "pattern", new Check(key.subList(1, 3), 2),
                        "trace", new Check(key.subList(3, 4), 1), "walkthrough", new Check(key.subList(4, 5), 1),
                        "assessment", new Check(key.subList(5, 9), 3)),
                Set.of("concept", "pattern", "trace", "walkthrough", "exercise", "assessment"));
    }

    private static final Map<String, Spec> LESSONS = Map.ofEntries(
            Map.entry("two-pointers", course(1, 2, 0, 1, 0, 2, 0, 1, 2)),
            Map.entry("traversal", course(1, 0, 2, 1, 0, 2, 1, 0, 2)),
            Map.entry("strings", course(2, 1, 0, 2, 1, 0, 2, 1, 0)),
            Map.entry("arithmetic", course(0, 2, 1, 0, 2, 1, 0, 2, 1)),
            Map.entry("hash-sets", course(1, 0, 2, 1, 0, 2, 1, 0, 2)),
            Map.entry("hash-maps", course(2, 1, 0, 2, 1, 0, 2, 1, 0)),
            Map.entry("stacks", course(0, 2, 1, 0, 2, 1, 0, 2, 1)),
            Map.entry("binary-search", course(1, 0, 2, 1, 0, 2, 1, 0, 2)),
            Map.entry("sliding-window", course(2, 1, 0, 2, 1, 0, 2, 1, 0)),
            Map.entry("prefix-sum", course(0, 2, 1, 0, 2, 1, 0, 2, 1)),
            Map.entry("recursion", course(1, 2, 0, 1, 0, 2, 1, 0, 2)),
            Map.entry("greedy", course(1, 2, 0, 1, 0, 2, 1, 0, 2)),
            Map.entry("dynamic-programming", course(1, 2, 0, 1, 0, 2, 1, 0, 2)));

    public static boolean supports(String id) { return LESSONS.containsKey(id); }
    public record Command(String type, String stage, List<Integer> answers) {}
    public record Snapshot(String current, Set<String> stages, boolean completed, Integer exerciseScore,
                           Integer exerciseTotal, Integer assessmentScore) {}
    public record Reply(Snapshot progress, List<Boolean> correct, String message) {}
    private final LessonProgressRepository repository;

    public StagedLessons(LessonProgressRepository repository) { this.repository = repository; }

    private LessonProgress lock(String email, String id) {
        // The account/technique upsert locks this row until the surrounding transaction commits.
        repository.recordActivity(email, id, false);
        return repository.findByUser_EmailAndTechnique(email, id);
    }

    private Reply reply(LessonProgress row, List<Boolean> correct, String message) {
        String current = row.getCurrentStage();
        if (current == null) current = LESSONS.get(row.getTechnique()).stages().getFirst();
        return new Reply(new Snapshot(current, Set.copyOf(row.getStages()), row.isCompleted(),
                row.getExerciseScore(), row.getExerciseTotal(), row.getAssessmentScore()), correct, message);
    }

    @Transactional
    public Reply act(String email, String id, Command command) {
        Spec spec = LESSONS.get(id);
        if (spec == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (command.type() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        LessonProgress row = lock(email, id);
        String stage = command.stage();
        switch (command.type()) {
            case "open" -> { }
            case "move" -> {
                if (stage == null || !spec.stages().contains(stage)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                row.setCurrentStage(stage);
            }
            case "check" -> {
                Check check = stage == null ? null : spec.checks().get(stage);
                List<Integer> answers = command.answers();
                if (check == null || answers == null || answers.size() != check.key().size()
                        || answers.stream().anyMatch(a -> a == null || a < 0 || a > 2)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                }
                List<Boolean> correct = new ArrayList<>();
                for (int i = 0; i < answers.size(); i++) correct.add(answers.get(i).equals(check.key().get(i)));
                int score = Collections.frequency(correct, true);
                if ("assessment".equals(stage)) row.setAssessmentScore(score);
                if (score >= check.minimum()) row.getStages().add(stage);
                return reply(row, correct, score + " of " + answers.size() + " correct.");
            }
            case "review-practice" -> row.getStages().add("practice");
            case "finish" -> {
                if (!row.getStages().containsAll(spec.required())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Complete the required checks first");
                }
                row.getStages().add("finish");
                row.setCompleted(true);
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        return reply(row, List.of(), "");
    }

    @Transactional
    public Reply recordExercise(String email, String id, int passed, int total, String feedback) {
        LessonProgress row = lock(email, id);
        row.setExerciseScore(passed);
        row.setExerciseTotal(total);
        if (passed == total && total > 0) row.getStages().add("exercise");
        return reply(row, List.of(), feedback);
    }
}
