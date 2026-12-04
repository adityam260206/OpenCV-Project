package com.visigesture.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record QuizScoreRequest(
        @Min(value = 0, message = "Score cannot be negative.")
        @Max(value = 50, message = "Score is out of range.")
        int score,

        @Min(value = 1, message = "Total must be at least 1.")
        @Max(value = 50, message = "Total is out of range.")
        int total
) {
}
