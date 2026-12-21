package com.aeris.repository;

import com.aeris.model.Incident;
import java.util.List;
import java.util.Optional;
import java.util.Collection;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.domain.Sort;

public interface IncidentRepository extends MongoRepository<Incident, String> {
    Optional<Incident> findByIncidentId(String incidentId);
    List<Incident> findByDisasterTypeAndLatitudeBetweenAndLongitudeBetween(
        String disasterType, double minLatitude, double maxLatitude,
        double minLongitude, double maxLongitude, Sort sort);
    long countByStatus(String status);
    long countByPriorityScoreGreaterThanEqual(int priorityScore);
    Optional<Incident> findFirstByOrderByPriorityScoreDesc();
    List<Incident> findByReporterIdOrderByCreatedAtDesc(String reporterId);
    List<Incident> findByReporterIdsContainingOrderByCreatedAtDesc(String reporterId);
    List<Incident> findByAssignedToOrderByCreatedAtDesc(String assignedTo);
    List<Incident> findByStatusIn(Collection<String> statuses);
}
