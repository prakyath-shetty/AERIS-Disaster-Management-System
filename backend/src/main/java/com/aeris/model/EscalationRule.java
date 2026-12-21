package com.aeris.model;

import java.time.Instant;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;
import com.fasterxml.jackson.annotation.JsonProperty;

@Document(collection = "escalationrules")
public class EscalationRule {
    @Id private String id;
    private String disasterType;
    private String severity;
    private int escalationAfterMinutes;
    private String escalateTo;
    private boolean active = true;
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;

    public String getId() { return id; }
    @JsonProperty("_id") public String getMongoId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getDisasterType() { return disasterType; }
    public void setDisasterType(String disasterType) { this.disasterType = disasterType; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public int getEscalationAfterMinutes() { return escalationAfterMinutes; }
    public void setEscalationAfterMinutes(int escalationAfterMinutes) { this.escalationAfterMinutes = escalationAfterMinutes; }
    public String getEscalateTo() { return escalateTo; }
    public void setEscalateTo(String escalateTo) { this.escalateTo = escalateTo; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
