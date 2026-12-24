package com.Darshan.user_service.repository;

import com.Darshan.user_service.model.LessonProgress;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {
    List<LessonProgress> findByUser_EmailOrderByLastOpenedDesc(String email);
    LessonProgress findByUser_EmailAndTechnique(String email, String technique);

    // One atomic write even if the same student opens or finishes a lesson in two tabs.
    @Transactional
    @Modifying
    @Query(value = """
        INSERT INTO lesson_progress (user_id, technique, last_opened, completed)
        SELECT id, :technique, UTC_TIMESTAMP(6), :completed FROM users WHERE email = :email
        ON DUPLICATE KEY UPDATE last_opened = UTC_TIMESTAMP(6),
                                completed = lesson_progress.completed OR :completed
        """, nativeQuery = true)
    void recordActivity(@Param("email") String email, @Param("technique") String technique,
                        @Param("completed") boolean completed);
}
