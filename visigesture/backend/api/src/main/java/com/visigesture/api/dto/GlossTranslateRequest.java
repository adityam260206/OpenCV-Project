package com.visigesture.api.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * tokens: recognized gloss labels in order.
 * context: optional recent conversation turns (e.g. "Hearing person: Where are you going?")
 * so the LLM can resolve short replies. Never contains camera data.
 */
public record GlossTranslateRequest(
        @NotEmpty(message = "At least one gloss token is required.")
        @Size(max = 60, message = "Too many tokens (max 60).")
        List<@Pattern(regexp = "^[A-Z][A-Z ]{0,39}$", message = "Tokens must be uppercase ASL gloss labels.") String> tokens,

        @Size(max = 6, message = "At most 6 context turns.")
        List<@Size(max = 300, message = "Context turns must be 300 characters or fewer.") String> context
) {
}
