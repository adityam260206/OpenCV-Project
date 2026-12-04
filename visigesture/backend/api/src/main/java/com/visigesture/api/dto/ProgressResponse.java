package com.visigesture.api.dto;

import java.time.Instant;
import java.util.List;

public record ProgressResponse(
        int demoXp,
        Integer quizBestScore,
        List<String> practicedPoses,
        long detectionCount,
        Instant updatedAt
) {
}
