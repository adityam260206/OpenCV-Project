package com.visigesture.api.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Persistent learning progress for one user (Demo XP, verified practice poses, best quiz score).
 * Replaces the session-only progress of v0.1.0.
 */
@Entity
@Table(name = "user_progress")
public class UserProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long userId;

    @Column(nullable = false)
    private int demoXp;

    private Integer quizBestScore;

    /** Comma-separated list of verified practice pose labels. */
    @Column(nullable = false, length = 1000)
    private String practicedPoses = "";

    @Column(nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    public List<String> getPracticedPoseList() {
        if (practicedPoses == null || practicedPoses.isBlank()) {
            return new ArrayList<>();
        }
        return new ArrayList<>(Arrays.asList(practicedPoses.split(",")));
    }

    public void setPracticedPoseList(List<String> poses) {
        this.practicedPoses = String.join(",", poses);
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public int getDemoXp() { return demoXp; }
    public void setDemoXp(int demoXp) { this.demoXp = demoXp; }
    public Integer getQuizBestScore() { return quizBestScore; }
    public void setQuizBestScore(Integer quizBestScore) { this.quizBestScore = quizBestScore; }
    public Instant getUpdatedAt() { return updatedAt; }
}
