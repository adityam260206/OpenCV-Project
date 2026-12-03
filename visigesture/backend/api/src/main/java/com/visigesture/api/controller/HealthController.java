package com.visigesture.api.controller;

import java.time.Instant;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    @GetMapping("/hello")
    public Map<String, Object> hello() {
        return Map.of(
                "status", "ok",
                "service", "VisiGesture API",
                "database", "H2 in-memory (local development only; data resets on restart)",
                "timestamp", Instant.now().toString()
        );
    }
}
