package com.Darshan.user_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
public class TestController {

    @GetMapping("/api/test/protected")
    public ResponseEntity<?> protectedRoute() {
        return ResponseEntity.ok("You are authenticated!");
    }
}