package com.Darshan.user_service.controller;

import com.Darshan.user_service.model.User;
import com.Darshan.user_service.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/user")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication authentication) {
        String email = authentication.getName(); // comes from the JWT filter
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return ResponseEntity.ok(new ProfileResponse(user.getName(), user.getEmail(), user.getRole()));
    }

    // simple inline response shape — never send back the password!
    record ProfileResponse(String name, String email, String role) {}
}