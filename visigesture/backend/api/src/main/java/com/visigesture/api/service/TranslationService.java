package com.visigesture.api.service;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.models.beta.messages.BetaMessage;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.BetaStopReason;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.visigesture.api.dto.GlossTranslateResponse;
import java.time.Duration;
import java.util.List;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Converts recognized ASL gloss tokens into an English sentence.
 * Uses Claude when ANTHROPIC_API_KEY is configured; otherwise (or on any failure)
 * falls back to the deterministic {@link GlossRules} formatter and says so in the response.
 */
@Service
public class TranslationService {

    private static final Logger log = LoggerFactory.getLogger(TranslationService.class);

    private static final String SYSTEM_PROMPT = """
            You convert ASL gloss tokens produced by a sign-recognition prototype into one short, \
            natural English sentence for a hearing listener.
            - Consecutive single letters are fingerspelling: join them into one word (usually a name).
            - ASL gloss omits articles and verb tenses; add only what is needed for grammatical English.
            - Do not add facts, emotions or intent that the tokens do not support.
            - Recognition can be noisy: drop obvious accidental duplicates.
            Reply with the sentence only, no quotes or explanation.""";

    private final AnthropicClient client;
    private final String model;

    public TranslationService(
            @Value("${app.translation.api-key:}") String apiKey,
            @Value("${app.translation.model:claude-opus-5-5}") String model,
            @Value("${app.translation.timeout-seconds:30}") long timeoutSeconds
    ) {
        this.model = model;
        this.client = apiKey == null || apiKey.isBlank()
                ? null
                : AnthropicOkHttpClient.builder()
                        .apiKey(apiKey)
                        .timeout(Duration.ofSeconds(timeoutSeconds))
                        .build();
    }

    public boolean isLlmEnabled() {
        return client != null;
    }

    public GlossTranslateResponse translate(List<String> tokens, List<String> context) {
        String rules = GlossRules.toEnglish(tokens);
        if (client == null) {
            return new GlossTranslateResponse(rules, "rules",
                    "Rule-based formatter (set ANTHROPIC_API_KEY on the backend to enable grammar-aware LLM translation).");
        }
        try {
            String gloss = String.join(" | ", tokens);
            StringBuilder prompt = new StringBuilder();
            if (context != null && !context.isEmpty()) {
                prompt.append("Recent conversation (for context only, do not translate it):\n");
                context.forEach(turn -> prompt.append("- ").append(turn).append('\n'));
                prompt.append('\n');
            }
            prompt.append("Gloss tokens to translate (in order): ").append(gloss);
            MessageCreateParams params = MessageCreateParams.builder()
                    .model(model)
                    .maxTokens(1024L)
                    .system(SYSTEM_PROMPT)
                    .outputConfig(BetaOutputConfig.builder().effort(BetaOutputConfig.Effort.LOW).build())
                    // Server-side fallback: if the model declines, the API retries on a fallback model.
                    .addBeta("server-side-fallback-2026-07-01")
                    .putAdditionalBodyProperty("fallbacks", JsonValue.from("default"))
                    .addUserMessage(prompt.toString())
                    .build();

            BetaMessage message = client.beta().messages().create(params);
            if (message.stopReason().map(BetaStopReason.REFUSAL::equals).orElse(false)) {
                return new GlossTranslateResponse(rules, "rules", "The LLM declined this request; showing the rule-based result.");
            }
            String text = message.content().stream()
                    .flatMap(block -> block.text().stream())
                    .map(t -> t.text().trim())
                    .collect(Collectors.joining(" "))
                    .trim();
            if (text.isEmpty()) {
                return new GlossTranslateResponse(rules, "rules", "The LLM returned no text; showing the rule-based result.");
            }
            return new GlossTranslateResponse(text, "claude",
                    "Grammar-aware post-processing by " + model + ". Review before relying on it.");
        } catch (RuntimeException ex) {
            log.warn("Claude translation failed, using rule-based fallback: {}", ex.getMessage());
            return new GlossTranslateResponse(rules, "rules", "LLM translation unavailable right now; showing the rule-based result.");
        }
    }
}
