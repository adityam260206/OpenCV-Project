package com.visigesture.api.dto;

/**
 * devCode is only populated when app.password-reset.expose-code=true (local development,
 * where no e-mail/SMS delivery exists). It is null in any shared environment.
 */
public record PasswordResetResponse(String message, String devCode, long expiresInMinutes) {
}
