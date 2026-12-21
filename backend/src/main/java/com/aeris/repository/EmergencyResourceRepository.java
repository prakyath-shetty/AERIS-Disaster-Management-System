package com.aeris.repository;

import com.aeris.model.EmergencyResource;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface EmergencyResourceRepository extends MongoRepository<EmergencyResource, String> {
    List<EmergencyResource> findByDepartmentAndStatus(String department, String status);
}
