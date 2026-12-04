package com.visigesture.api.service;

import com.visigesture.api.dto.ChangePasswordRequest;
import com.visigesture.api.dto.PasswordResetConfirmRequest;
import com.visigesture.api.dto.PasswordResetResponse;
import com.visigesture.api.dto.UpdateProfileRequest;
import com.visigesture.api.dto.UserResponse;
import com.visigesture.api.exception.ApiException;
import com.visigesture.api.model.AppUser;
import com.visigesture.api.model.PasswordResetToken;
import com.visigesture.api.repository.AppUserRepository;
import com.visigesture.api.repository.PasswordResetTokenRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AppUserRepository userRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean exposeResetCode;
    private final long resetTtlMinutes;

    public AccountService(
            AppUserRepository userRepository,
            PasswordResetTokenRepository resetTokenRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.password-reset.expose-code:false}") boolean exposeResetCode,
            @Value("${app.password-reset.ttl-minutes:15}") long resetTtlMinutes
    ) {
        this.userRepository = userRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.exposeResetCode = exposeResetCode;
        this.resetTtlMinutes = resetTtlMinutes;
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        AppUser user = requireUser(userId);
        String email = Identifiers.normalizeEmail(request.email());
        String mobile = Identifiers.requireValidMobile(request.mobile());

        userRepository.findByEmailIgnoreCase(email)
                .filter(other -> !other.getId().equals(userId))
                .ifPresent(other -> {
                    throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
                });
        userRepository.findByMobile(mobile)
                .filter(other -> !other.getId().equals(userId))
                .ifPresent(other -> {
                    throw new ApiException(HttpStatus.CONFLICT, "An account with this mobile number already exists.");
                });

        user.setName(request.name().trim());
        user.setEmail(email);
        user.setMobile(mobile);
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        AppUser user = requireUser(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must differ from the current password.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    /**
     * Issues a one-time 8-digit reset code. The response never reveals whether the account
     * exists; the code itself is only returned when local-dev exposure is enabled.
     */
    @Transactional
    public PasswordResetResponse requestReset(String identifier) {
        String trimmed = identifier.trim();
        Optional<AppUser> userOpt = trimmed.contains("@")
                ? userRepository.findByEmailIgnoreCase(Identifiers.normalizeEmail(trimmed))
                : userRepository.findByMobile(Identifiers.normalizeMobile(trimmed));

        String message = "If an account matches, a reset code has been issued. It expires in "
                + resetTtlMinutes + " minutes.";
        if (userOpt.isEmpty()) {
            return new PasswordResetResponse(message, null, resetTtlMinutes);
        }

        AppUser user = userOpt.get();
        // Invalidate any earlier unused codes for this user
        resetTokenRepository.findByUserIdAndUsedFalse(user.getId()).forEach(t -> t.setUsed(true));

        String code = String.format("%08d", RANDOM.nextInt(100_000_000));
        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(user.getId());
        token.setCodeHash(sha256(code));
        token.setExpiresAt(Instant.now().plus(Duration.ofMinutes(resetTtlMinutes)));
        resetTokenRepository.save(token);

        if (exposeResetCode) {
            log.info("Password reset code issued for user {} (dev exposure enabled)", user.getId());
            return new PasswordResetResponse(message, code, resetTtlMinutes);
        }
        return new PasswordResetResponse(message, null, resetTtlMinutes);
    }

    @Transactional
    public void confirmReset(PasswordResetConfirmRequest request) {
        PasswordResetToken token = resetTokenRepository.findByCodeHash(sha256(request.code().trim()))
                .filter(t -> !t.isUsed() && t.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Reset code is invalid or has expired."));
        AppUser user = requireUser(token.getUserId());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        token.setUsed(true);
        userRepository.save(user);
        resetTokenRepository.save(token);
    }

    private AppUser requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User session is no longer valid."));
    }

    private static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
