package com.aeris.repository;

import com.aeris.model.EscalationRule;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface EscalationRuleRepository extends MongoRepository<EscalationRule, String> {
    List<EscalationRule> findByDisasterTypeAndSeverityAndActiveOrderByEscalationAfterMinutesAsc(
        String disasterType, String severity, boolean active);
}
