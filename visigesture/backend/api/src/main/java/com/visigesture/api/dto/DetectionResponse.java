package com.visigesture.api.dto;

import com.visigesture.api.model.DetectionEvent;
import java.time.Instant;

public record DetectionResponse(Long id, String sign, double heuristicScore, String engine, String source, Instant createdAt) {
    public static DetectionResponse from(DetectionEvent e) {
        return new DetectionResponse(e.getId(), e.getSign(), e.getHeuristicScore(), e.getEngine(), e.getSource(), e.getCreatedAt());
    }
}
