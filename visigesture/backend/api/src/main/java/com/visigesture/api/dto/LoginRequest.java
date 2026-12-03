package com.visigesture.api.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Email or mobile number is required.")
        String identifier,

        @NotBlank(message = "Password is required.")
        String password
) {
}
