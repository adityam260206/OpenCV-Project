package com.visigesture.api.service;

import com.visigesture.api.dto.AuthResponse;
import com.visigesture.api.dto.LoginRequest;
import com.visigesture.api.dto.RegisterRequest;
import com.visigesture.api.dto.UserResponse;
import com.visigesture.api.exception.ApiException;
import com.visigesture.api.model.AppUser;
import com.visigesture.api.repository.AppUserRepository;
import java.util.Locale;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Passwords do not match.");
        }

        String normalizedEmail = normalizeEmail(request.email());
        String normalizedMobile = normalizeMobile(request.mobile());

        if (normalizedMobile.replace("+", "").length() < 7 || normalizedMobile.replace("+", "").length() > 15) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Mobile number must contain between 7 and 15 digits."
            );
        }

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        if (userRepository.existsByMobile(normalizedMobile)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this mobile number already exists.");
        }

        AppUser user = new AppUser();
        user.setName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setMobile(normalizedMobile);
        user.setPasswordHash(passwordEncoder.encode(request.password()));

        AppUser savedUser = userRepository.save(user);
        return buildAuthResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String identifier = request.identifier().trim();
        Optional<AppUser> userOpt = identifier.contains("@")
                ? userRepository.findByEmailIgnoreCase(normalizeEmail(identifier))
                : userRepository.findByMobile(normalizeMobile(identifier));

        AppUser user = userOpt
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email/mobile number or password."
                ));

        return buildAuthResponse(user);
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User session is no longer valid."));
        return UserResponse.from(user);
    }

    private AuthResponse buildAuthResponse(AppUser user) {
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), UserResponse.from(user));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeMobile(String mobile) {
        return mobile.trim().replaceAll("[\\s\\-()]", "");
    }
}
