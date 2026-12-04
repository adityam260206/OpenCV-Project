package com.visigesture.api.dto;

import jakarta.validation.constraints.NotBlank;

public record PasswordResetRequest(
        @NotBlank(message = "Email or mobile number is required.")
        String identifier
) {
}
