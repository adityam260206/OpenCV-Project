package com.visigesture.api.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Transparent, deterministic gloss-to-English formatter used when no LLM is configured
 * (and as the fallback when the LLM call fails). It joins fingerspelled letters into words,
 * maps known glosses to English words, removes accidental repeats and adds punctuation.
 * It does NOT model ASL grammar.
 */
public final class GlossRules {

    private static final Map<String, String> GLOSS_TO_ENGLISH = Map.ofEntries(
            Map.entry("HELLO", "hello"),
            Map.entry("I LOVE YOU", "I love you"),
            Map.entry("THANK YOU", "thank you"),
            Map.entry("PLEASE", "please"),
            Map.entry("SORRY", "sorry"),
            Map.entry("HELP", "help"),
            Map.entry("WATER", "water"),
            Map.entry("GOODBYE", "goodbye"),
            Map.entry("YES", "yes"),
            Map.entry("NO", "no")
    );

    private static final Set<String> GREETINGS = Set.of("HELLO", "GOODBYE");

    private GlossRules() {
    }

    public static String toEnglish(List<String> tokens) {
        List<String> cleaned = new ArrayList<>();
        String previous = null;
        for (String raw : tokens) {
            if (raw == null || raw.isBlank()) continue;
            String token = raw.trim().toUpperCase(Locale.ROOT);
            // Collapse accidental repeats of multi-letter signs (letters may legitimately repeat: "ANN")
            if (token.length() > 1 && token.equals(previous)) continue;
            cleaned.add(token);
            previous = token;
        }
        if (cleaned.isEmpty()) return "";

        List<String> words = new ArrayList<>();
        StringBuilder spelled = new StringBuilder();
        boolean greetingFirst = GREETINGS.contains(cleaned.get(0));
        for (String token : cleaned) {
            if (token.length() == 1) {
                spelled.append(token);
                continue;
            }
            flush(spelled, words);
            words.add(GLOSS_TO_ENGLISH.getOrDefault(token, token.toLowerCase(Locale.ROOT)));
        }
        flush(spelled, words);

        StringBuilder sentence = new StringBuilder();
        for (int i = 0; i < words.size(); i++) {
            if (i > 0) sentence.append(i == 1 && greetingFirst ? ", " : " ");
            sentence.append(words.get(i));
        }
        String text = sentence.toString();
        text = Character.toUpperCase(text.charAt(0)) + text.substring(1);
        boolean exclamation = words.size() == 1 && (greetingFirst || cleaned.get(0).equals("HELP"));
        return text + (exclamation ? "!" : ".");
    }

    private static void flush(StringBuilder spelled, List<String> words) {
        if (spelled.length() == 0) return;
        String w = spelled.toString();
        words.add(w.charAt(0) + w.substring(1).toLowerCase(Locale.ROOT));
        spelled.setLength(0);
    }
}
