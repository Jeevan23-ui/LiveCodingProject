package com.Darshan.user_service.repository;

import com.Darshan.user_service.model.Resume;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ResumeRepository extends JpaRepository<Resume, Long> {
    Optional<Resume> findByUserEmail(String userEmail);
}