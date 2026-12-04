package com.visigesture.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record DetectionRequest(
        @NotBlank(message = "Sign label is required.")
        @Pattern(regexp = "^[A-Z][A-Z ]{0,39}$", message = "Sign label must be uppercase letters/spaces (max 40).")
        String sign,

        @DecimalMin(value = "0.0", message = "Heuristic score must be between 0 and 1.")
        @DecimalMax(value = "1.0", message = "Heuristic score must be between 0 and 1.")
        double heuristicScore,

        @Pattern(regexp = "^(rules|motion|two-hand|custom-model)?$", message = "Unknown engine.")
        String engine,

        @Pattern(regexp = "^(web|mobile)?$", message = "Source must be web or mobile.")
        String source
) {
}
