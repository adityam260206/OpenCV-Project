package com.visigesture.api.controller;

import com.visigesture.api.dto.DetectionRequest;
import com.visigesture.api.dto.DetectionResponse;
import com.visigesture.api.dto.PracticeRequest;
import com.visigesture.api.dto.ProgressResponse;
import com.visigesture.api.dto.QuizScoreRequest;
import com.visigesture.api.security.CurrentUser;
import com.visigesture.api.service.ProgressService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/progress")
public class ProgressController {

    private final ProgressService progressService;

    public ProgressController(ProgressService progressService) {
        this.progressService = progressService;
    }

    @GetMapping
    public ProgressResponse get(Authentication authentication) {
        return progressService.get(CurrentUser.id(authentication));
    }

    @PostMapping("/practice")
    public ProgressResponse practice(Authentication authentication, @Valid @RequestBody PracticeRequest request) {
        return progressService.recordPractice(CurrentUser.id(authentication), request.pose());
    }

    @PostMapping("/quiz")
    public ProgressResponse quiz(Authentication authentication, @Valid @RequestBody QuizScoreRequest request) {
        return progressService.recordQuiz(CurrentUser.id(authentication), request);
    }

    @GetMapping("/detections")
    public List<DetectionResponse> detections(
            Authentication authentication, @RequestParam(defaultValue = "30") int limit) {
        return progressService.recentDetections(CurrentUser.id(authentication), limit);
    }

    @PostMapping("/detections")
    public ResponseEntity<DetectionResponse> addDetection(
            Authentication authentication, @Valid @RequestBody DetectionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(progressService.addDetection(CurrentUser.id(authentication), request));
    }

    @DeleteMapping("/detections")
    public Map<String, Long> clearDetections(Authentication authentication) {
        return Map.of("deleted", progressService.clearDetections(CurrentUser.id(authentication)));
    }
}
