package com.aeris.security;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

@Component
public class SosRateLimiter {
    private static final int LIMIT = 3;
    private static final Duration WINDOW = Duration.ofMinutes(5);
    private final ConcurrentHashMap<String, ArrayDeque<Instant>> reports = new ConcurrentHashMap<>();

    public synchronized boolean allow(String key) {
        Instant now = Instant.now();
        ArrayDeque<Instant> recent = reports.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        while (!recent.isEmpty() && recent.peekFirst().isBefore(now.minus(WINDOW))) {
            recent.removeFirst();
        }
        if (recent.size() >= LIMIT) return false;
        recent.addLast(now);
        if (reports.size() > 10_000) {
            reports.entrySet().removeIf(entry -> entry.getValue().isEmpty()
                || entry.getValue().peekLast().isBefore(now.minus(WINDOW)));
        }
        return true;
    }
}
