package com.visigesture.api.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * One accepted sign from the Live Translation queue. Stores only the label and its
 * heuristic score - never camera frames or landmark coordinates.
 */
@Entity
@Table(name = "detection_history", indexes = @Index(name = "idx_detection_user_time", columnList = "userId, createdAt"))
public class DetectionEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 40)
    private String sign;

    @Column(nullable = false)
    private double heuristicScore;

    /** Which recognizer produced it: rules, motion, two-hand, custom-model. */
    @Column(nullable = false, length = 20)
    private String engine;

    @Column(nullable = false, length = 20)
    private String source;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getSign() { return sign; }
    public void setSign(String sign) { this.sign = sign; }
    public double getHeuristicScore() { return heuristicScore; }
    public void setHeuristicScore(double heuristicScore) { this.heuristicScore = heuristicScore; }
    public String getEngine() { return engine; }
    public void setEngine(String engine) { this.engine = engine; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public Instant getCreatedAt() { return createdAt; }
}
