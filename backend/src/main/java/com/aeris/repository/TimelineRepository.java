package com.aeris.repository;

import com.aeris.model.Timeline;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface TimelineRepository extends MongoRepository<Timeline, String> {
    List<Timeline> findByIncidentIdOrderByCreatedAtAsc(String incidentId);
}
