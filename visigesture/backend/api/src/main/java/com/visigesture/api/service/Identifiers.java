package com.visigesture.api.service;

import com.visigesture.api.exception.ApiException;
import java.util.Locale;
import org.springframework.http.HttpStatus;

/** Shared normalization for the e-mail and mobile identifiers users sign in with. */
public final class Identifiers {

    private Identifiers() {
    }

    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public static String normalizeMobile(String mobile) {
        return mobile.trim().replaceAll("[\\s\\-()]", "");
    }

    /** Normalizes and checks the 7-15 digit rule shared by sign-up and profile update. */
    public static String requireValidMobile(String mobile) {
        String normalized = normalizeMobile(mobile);
        int digits = normalized.replace("+", "").length();
        if (digits < 7 || digits > 15) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mobile number must contain between 7 and 15 digits.");
        }
        return normalized;
    }
}
