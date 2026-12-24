package com.Darshan.user_service.controller;

import com.Darshan.user_service.model.Resume;
import com.Darshan.user_service.repository.ResumeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.*;

@RestController
@RequestMapping("/api/resume")
public class ResumeController {

    @Autowired
    private ResumeRepository resumeRepository;

    @Value("${resume.upload.dir}")
    private String uploadDir;

    @PostMapping("/upload")
    public ResponseEntity<?> upload(@RequestParam("file") MultipartFile file, Authentication authentication) throws IOException {
        String email = authentication.getName();

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body("No file selected");
        }
        String originalFilename = file.getOriginalFilename();
        boolean isPdfContentType = "application/pdf".equals(file.getContentType());
        boolean isPdfExtension = originalFilename != null && originalFilename.toLowerCase().endsWith(".pdf");

        if (!isPdfContentType && !isPdfExtension) {
            return ResponseEntity.badRequest().body("Only PDF files are allowed");
        }

        // Make sure the upload folder exists
        Path dirPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(dirPath);

        // Unique filename so different students' uploads never collide
        String storedFileName = java.util.UUID.randomUUID().toString() + ".pdf";
        Path filePath = dirPath.resolve(storedFileName);
        try (var input = file.getInputStream()) {
            Files.copy(input, filePath, StandardCopyOption.REPLACE_EXISTING);
        }

        // Replace any existing resume record for this user
        Resume resume = resumeRepository.findByUserEmail(email).orElse(new Resume());
        String previousFile = resume.getFilePath();
        resume.setUserEmail(email);
        resume.setFileName(file.getOriginalFilename());
        resume.setFilePath(filePath.toString());
        resume.setUploadedAt(java.time.LocalDateTime.now());
        try {
            resumeRepository.save(resume);
        } catch (RuntimeException error) {
            Files.deleteIfExists(filePath);
            throw error;
        }
        if (previousFile != null) {
            Path previous = Paths.get(previousFile).toAbsolutePath().normalize();
            if (dirPath.equals(previous.getParent())) Files.deleteIfExists(previous);
        }

        return ResponseEntity.ok(resume);
    }

    @GetMapping("/mine")
    public ResponseEntity<?> getMyResume(Authentication authentication) {
        String email = authentication.getName();
        return resumeRepository.findByUserEmail(email)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    @DeleteMapping("/mine")
    public ResponseEntity<?> deleteMine(Authentication authentication) throws IOException {
        var found = resumeRepository.findByUserEmail(authentication.getName());
        if (found.isPresent()) {
            Resume resume = found.get();
            Files.deleteIfExists(Paths.get(resume.getFilePath()));
            resumeRepository.delete(resume);
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/download")
    public ResponseEntity<Resource> download(Authentication authentication) throws IOException {
        String email = authentication.getName();
        Resume resume = resumeRepository.findByUserEmail(email)
                .orElseThrow(() -> new RuntimeException("No resume uploaded yet"));

        File file = new File(resume.getFilePath());
        Resource fileResource = new FileSystemResource(file);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + resume.getFileName() + "\"")
                .body(fileResource);
    }
}
