package com.visigesture.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Full name is required.")
        @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
        String name,

        @NotBlank(message = "Email address is required.")
        @Email(message = "Enter a valid email address.")
        @Size(max = 150, message = "Email address is too long.")
        String email,

        @NotBlank(message = "Mobile number is required.")
        @Pattern(
                regexp = "^[+]?[0-9\\s\\-()]{7,20}$",
                message = "Enter a valid mobile number (7 to 15 digits, optional leading +)."
        )
        String mobile,

        @NotBlank(message = "Password is required.")
        @Size(min = 8, max = 100, message = "Password must be at least 8 characters.")
        String password,

        @NotBlank(message = "Please confirm your password.")
        String confirmPassword
) {
}
