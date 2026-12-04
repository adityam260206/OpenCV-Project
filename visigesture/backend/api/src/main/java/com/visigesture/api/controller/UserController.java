package com.visigesture.api.controller;

import com.visigesture.api.dto.ChangePasswordRequest;
import com.visigesture.api.dto.UpdateProfileRequest;
import com.visigesture.api.dto.UserResponse;
import com.visigesture.api.security.CurrentUser;
import com.visigesture.api.service.AccountService;
import com.visigesture.api.service.AuthService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users/me")
public class UserController {

    private final AuthService authService;
    private final AccountService accountService;

    public UserController(AuthService authService, AccountService accountService) {
        this.authService = authService;
        this.accountService = accountService;
    }

    @GetMapping
    public UserResponse me(Authentication authentication) {
        return authService.getCurrentUser(CurrentUser.id(authentication));
    }

    @PutMapping
    public UserResponse update(Authentication authentication, @Valid @RequestBody UpdateProfileRequest request) {
        return accountService.updateProfile(CurrentUser.id(authentication), request);
    }

    @PostMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication authentication, @Valid @RequestBody ChangePasswordRequest request) {
        accountService.changePassword(CurrentUser.id(authentication), request);
        return ResponseEntity.ok(Map.of("message", "Password updated."));
    }
}
