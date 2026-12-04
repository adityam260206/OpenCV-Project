package com.visigesture.api.controller;

import com.visigesture.api.dto.PasswordResetConfirmRequest;
import com.visigesture.api.dto.PasswordResetRequest;
import com.visigesture.api.dto.PasswordResetResponse;
import com.visigesture.api.service.AccountService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth/password-reset")
public class PasswordResetController {

    private final AccountService accountService;

    public PasswordResetController(AccountService accountService) {
        this.accountService = accountService;
    }

    @PostMapping("/request")
    public PasswordResetResponse request(@Valid @RequestBody PasswordResetRequest request) {
        return accountService.requestReset(request.identifier());
    }

    @PostMapping("/confirm")
    public Map<String, String> confirm(@Valid @RequestBody PasswordResetConfirmRequest request) {
        accountService.confirmReset(request);
        return Map.of("message", "Password has been reset. You can now sign in.");
    }
}
