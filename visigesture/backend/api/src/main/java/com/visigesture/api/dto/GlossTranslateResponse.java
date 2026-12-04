package com.visigesture.api.dto;

/** engine is "claude" or "rules"; note explains fallbacks so the UI can show it honestly. */
public record GlossTranslateResponse(String text, String engine, String note) {
}
