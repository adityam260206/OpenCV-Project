package com.visigesture.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record PracticeRequest(
        @NotBlank(message = "Pose label is required.")
        @Pattern(regexp = "^[A-Z][A-Z ]{0,39}$", message = "Pose label must be uppercase letters/spaces (max 40).")
        String pose
) {
}
