package com.aeris.model;

import java.util.List;

public record AiAnalysis(
    String disasterType,
    String severity,
    String descriptionAnalysis,
    String summary,
    PriorityRecommendation priorityRecommendation,
    List<String> recommendedResources,
    List<String> suggestedActions,
    boolean available,
    String status,
    boolean requiresHumanReview
) {
    public record PriorityRecommendation(String level, String rationale) {}

    public static AiAnalysis unavailable() {
        return new AiAnalysis(null, null, null, null, null,
            List.of(), List.of(), false, "UNAVAILABLE", true);
    }

    public int priorityScore() {
        if (!available || priorityRecommendation == null) return 0;
        return switch (priorityRecommendation.level()) {
            case "IMMEDIATE" -> 95;
            case "URGENT" -> 80;
            case "STANDARD" -> 55;
            case "LOW" -> 30;
            default -> 0;
        };
    }
}
