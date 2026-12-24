package com.Darshan.user_service.model;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;
import java.util.HashSet;
import java.util.Set;

@Entity
@Getter
@Table(name = "lesson_progress", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "technique"}))
public class LessonProgress {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 64)
    private String technique;

    @Column(name = "last_opened", nullable = false)
    private Instant lastOpened;

    @Column(nullable = false)
    @Setter private boolean completed;

    @Setter private String currentStage;
    @Setter private Integer exerciseScore;
    @Setter private Integer exerciseTotal;
    @Setter private Integer assessmentScore;

    @ElementCollection
    @CollectionTable(name = "lesson_stage_credit", joinColumns = @JoinColumn(name = "progress_id"),
            uniqueConstraints = @UniqueConstraint(columnNames = {"progress_id", "stage"}))
    @Column(name = "stage", nullable = false, length = 32)
    private Set<String> stages = new HashSet<>();
}
