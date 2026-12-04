package com.visigesture.api.controller;

import java.time.Instant;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    private final String datasourceUrl;

    public HealthController(@Value("${spring.datasource.url:}") String datasourceUrl) {
        this.datasourceUrl = datasourceUrl;
    }

    @GetMapping("/hello")
    public Map<String, Object> hello() {
        return Map.of(
                "status", "ok",
                "service", "VisiGesture API",
                "version", "0.2.0",
                "database", describeDatabase(),
                "timestamp", Instant.now().toString()
        );
    }

    private String describeDatabase() {
        if (datasourceUrl.startsWith("jdbc:postgresql")) return "PostgreSQL (persistent)";
        if (datasourceUrl.startsWith("jdbc:h2:file")) return "H2 file database (persistent, local development)";
        if (datasourceUrl.startsWith("jdbc:h2:mem")) return "H2 in-memory (data resets on restart)";
        return "Unknown";
    }
}
