package com.aeris.repository;

import com.aeris.model.IncidentHistory;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface IncidentHistoryRepository extends MongoRepository<IncidentHistory, String> {
    List<IncidentHistory> findByIncidentIdOrderByCreatedAtAsc(String incidentId);
}
