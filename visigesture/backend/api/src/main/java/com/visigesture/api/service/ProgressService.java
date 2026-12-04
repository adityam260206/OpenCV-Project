package com.visigesture.api.service;

import com.visigesture.api.dto.DetectionRequest;
import com.visigesture.api.dto.DetectionResponse;
import com.visigesture.api.dto.ProgressResponse;
import com.visigesture.api.dto.QuizScoreRequest;
import com.visigesture.api.exception.ApiException;
import com.visigesture.api.model.DetectionEvent;
import com.visigesture.api.model.UserProgress;
import com.visigesture.api.repository.DetectionEventRepository;
import com.visigesture.api.repository.UserProgressRepository;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Server-side progress so XP, verified poses, quiz scores and detection history persist
 * across sessions and devices. XP is awarded by the server (25 per newly verified pose),
 * so clients cannot set arbitrary totals.
 */
@Service
public class ProgressService {

    public static final int XP_PER_VERIFIED_POSE = 25;
    public static final int MAX_HISTORY = 200;

    private final UserProgressRepository progressRepository;
    private final DetectionEventRepository detectionRepository;

    public ProgressService(UserProgressRepository progressRepository, DetectionEventRepository detectionRepository) {
        this.progressRepository = progressRepository;
        this.detectionRepository = detectionRepository;
    }

    @Transactional
    public ProgressResponse get(Long userId) {
        return toResponse(loadOrCreate(userId));
    }

    @Transactional
    public ProgressResponse recordPractice(Long userId, String pose) {
        UserProgress progress = loadOrCreate(userId);
        List<String> poses = progress.getPracticedPoseList();
        if (!poses.contains(pose)) {
            poses.add(pose);
            progress.setPracticedPoseList(poses);
            progress.setDemoXp(progress.getDemoXp() + XP_PER_VERIFIED_POSE);
            progressRepository.save(progress);
        }
        return toResponse(progress);
    }

    @Transactional
    public ProgressResponse recordQuiz(Long userId, QuizScoreRequest request) {
        if (request.score() > request.total()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Score cannot exceed the number of questions.");
        }
        UserProgress progress = loadOrCreate(userId);
        Integer best = progress.getQuizBestScore();
        if (best == null || request.score() > best) {
            progress.setQuizBestScore(request.score());
            progressRepository.save(progress);
        }
        return toResponse(progress);
    }

    @Transactional
    public DetectionResponse addDetection(Long userId, DetectionRequest request) {
        DetectionEvent event = new DetectionEvent();
        event.setUserId(userId);
        event.setSign(request.sign());
        event.setHeuristicScore(request.heuristicScore());
        event.setEngine(blankTo(request.engine(), "rules"));
        event.setSource(blankTo(request.source(), "web"));
        return DetectionResponse.from(detectionRepository.save(event));
    }

    @Transactional(readOnly = true)
    public List<DetectionResponse> recentDetections(Long userId, int limit) {
        int size = Math.max(1, Math.min(limit, MAX_HISTORY));
        return detectionRepository.findByUserIdOrderByCreatedAtDescIdDesc(userId, PageRequest.of(0, size))
                .stream().map(DetectionResponse::from).toList();
    }

    @Transactional
    public long clearDetections(Long userId) {
        return detectionRepository.deleteByUserId(userId);
    }

    private UserProgress loadOrCreate(Long userId) {
        return progressRepository.findByUserId(userId).orElseGet(() -> {
            UserProgress created = new UserProgress();
            created.setUserId(userId);
            return progressRepository.save(created);
        });
    }

    private ProgressResponse toResponse(UserProgress p) {
        return new ProgressResponse(
                p.getDemoXp(),
                p.getQuizBestScore(),
                p.getPracticedPoseList(),
                detectionRepository.countByUserId(p.getUserId()),
                p.getUpdatedAt()
        );
    }

    private static String blankTo(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }
}
