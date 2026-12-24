package com.Darshan.user_service.controller;

import com.Darshan.user_service.dto.*;
import com.Darshan.user_service.model.User;
import com.Darshan.user_service.repository.UserRepository;
import com.Darshan.user_service.security.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.*;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private AuthenticationManager authenticationManager;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        if (req.getName() == null || req.getName().isBlank() || req.getName().length() > 255) {
            return ResponseEntity.badRequest().body("Enter a name of up to 255 characters.");
        }
        String email = req.getEmail() == null ? "" : req.getEmail().strip();
        if (email.length() > 254 || !email.matches("[^\\s@]+@[^\\s@]+")) {
            return ResponseEntity.badRequest().body("Enter a valid email address.");
        }
        if (req.getPassword() == null || req.getPassword().isBlank()
                || req.getPassword().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            return ResponseEntity.badRequest().body("Enter a password of up to 72 UTF-8 bytes.");
        }
        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body("Email already registered");
        }
        User user = new User();
        user.setName(req.getName());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        user.setRole("STUDENT"); // everyone registers as a student; an admin is set in the database
        try {
            userRepository.save(user);
        } catch (org.springframework.dao.DataIntegrityViolationException conflict) {
            if (userRepository.existsByEmail(email)) return ResponseEntity.badRequest().body("Email already registered");
            throw conflict;
        }
        return ResponseEntity.ok("Registered successfully");
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword())
            );
        } catch (AuthenticationException e) {
            return ResponseEntity.status(401).body("Invalid email or password");
        }

        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));
        String role = user.getRole() != null ? user.getRole() : "STUDENT";

        String token = jwtUtil.generateToken(user.getEmail(), role);
        return ResponseEntity.ok(new AuthResponse(token));
    }
}
