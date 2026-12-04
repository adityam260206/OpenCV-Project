package com.visigesture.api.controller;

import com.visigesture.api.dto.GlossTranslateRequest;
import com.visigesture.api.dto.GlossTranslateResponse;
import com.visigesture.api.service.TranslationService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/translate")
public class TranslationController {

    private final TranslationService translationService;

    public TranslationController(TranslationService translationService) {
        this.translationService = translationService;
    }

    @PostMapping("/gloss")
    public GlossTranslateResponse gloss(@Valid @RequestBody GlossTranslateRequest request) {
        return translationService.translate(request.tokens(), request.context());
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of("llmEnabled", translationService.isLlmEnabled());
    }
}
