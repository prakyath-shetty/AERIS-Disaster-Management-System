package com.aeris.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import com.fasterxml.jackson.annotation.JsonProperty;

@Document(collection = "incidents")
@CompoundIndexes({
    @CompoundIndex(name = "incident_location_type", def = "{'latitude': 1, 'longitude': 1, 'disasterType': 1}")
})
public class Incident {
    @Id private String id;
    @Indexed(unique = true) private String incidentId;
    @Field("latitude") private Double latitude;
    @Field("longitude") private Double longitude;
    private String locationName;
    private String deviceId;
    private Integer reportCount = 1;
    private String source = "app";
    private String disasterType = "other";
    private String severity = "medium";
    private String status = "pending";
    private Integer priorityScore = 0;
    private Integer communityConfidence = 40;
    private String aiSummary;
    private AiAnalysis aiAnalysis;
    private boolean aiAnalysisAvailable;
    private String aiAnalysisStatus = "PENDING";
    private String locationIntegrationStatus;
    private String resourceIntegrationStatus;
    private String description;
    private String assignedTo;
    private String escalatedTo;
    private Instant escalatedAt;
    private String reporterId;
    private List<String> reporterIds = new ArrayList<>();
    private String updatedBy;
    private String authorityNote;
    private Map<String, Object> verification;
    private List<String> recommendedResources = new ArrayList<>();
    private List<Map<String, Object>> nearestResources = new ArrayList<>();
    private Map<String, Object> nearestHospital;
    private Map<String, Object> nearestFireStation;
    private Map<String, Object> nearestPoliceStation;
    private Map<String, Object> nearestShelter;
    private List<String> dispatchAuthorities = new ArrayList<>();
    private String dispatchPriority = "LOW";
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;

    public String getId() { return id; }
    @JsonProperty("_id") public String getMongoId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getIncidentId() { return incidentId; }
    public void setIncidentId(String incidentId) { this.incidentId = incidentId; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public String getLocationName() { return locationName; }
    public void setLocationName(String locationName) { this.locationName = locationName; }
    public String getDeviceId() { return deviceId; }
    public void setDeviceId(String deviceId) { this.deviceId = deviceId; }
    public Integer getReportCount() { return reportCount; }
    public void setReportCount(Integer reportCount) { this.reportCount = reportCount; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDisasterType() { return disasterType; }
    public void setDisasterType(String disasterType) { this.disasterType = disasterType == null ? "other" : disasterType.toLowerCase(); }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity == null ? "medium" : severity.toLowerCase(); }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status == null ? "pending" : status.toLowerCase(); }
    public Integer getPriorityScore() { return priorityScore; }
    public void setPriorityScore(Integer priorityScore) { this.priorityScore = priorityScore; }
    public Integer getCommunityConfidence() { return communityConfidence; }
    public void setCommunityConfidence(Integer communityConfidence) { this.communityConfidence = communityConfidence; }
    public String getAiSummary() { return aiSummary; }
    public void setAiSummary(String aiSummary) { this.aiSummary = aiSummary; }
    public AiAnalysis getAiAnalysis() { return aiAnalysis; }
    public void setAiAnalysis(AiAnalysis aiAnalysis) { this.aiAnalysis = aiAnalysis; }
    public boolean isAiAnalysisAvailable() { return aiAnalysisAvailable; }
    public void setAiAnalysisAvailable(boolean aiAnalysisAvailable) { this.aiAnalysisAvailable = aiAnalysisAvailable; }
    public String getAiAnalysisStatus() { return aiAnalysisStatus; }
    public void setAiAnalysisStatus(String aiAnalysisStatus) { this.aiAnalysisStatus = aiAnalysisStatus; }
    public String getLocationIntegrationStatus() { return locationIntegrationStatus; }
    public void setLocationIntegrationStatus(String locationIntegrationStatus) { this.locationIntegrationStatus = locationIntegrationStatus; }
    public String getResourceIntegrationStatus() { return resourceIntegrationStatus; }
    public void setResourceIntegrationStatus(String resourceIntegrationStatus) { this.resourceIntegrationStatus = resourceIntegrationStatus; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getAssignedTo() { return assignedTo; }
    public void setAssignedTo(String assignedTo) { this.assignedTo = assignedTo; }
    public String getEscalatedTo() { return escalatedTo; }
    public void setEscalatedTo(String escalatedTo) { this.escalatedTo = escalatedTo; }
    public Instant getEscalatedAt() { return escalatedAt; }
    public void setEscalatedAt(Instant escalatedAt) { this.escalatedAt = escalatedAt; }
    public String getReporterId() { return reporterId; }
    public void setReporterId(String reporterId) { this.reporterId = reporterId; }
    public List<String> getReporterIds() { return reporterIds; }
    public void setReporterIds(List<String> reporterIds) { this.reporterIds = reporterIds; }
    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }
    public String getAuthorityNote() { return authorityNote; }
    public void setAuthorityNote(String authorityNote) { this.authorityNote = authorityNote; }
    public Map<String, Object> getVerification() { return verification; }
    public void setVerification(Map<String, Object> verification) { this.verification = verification; }
    public List<String> getRecommendedResources() { return recommendedResources; }
    public void setRecommendedResources(List<String> recommendedResources) { this.recommendedResources = recommendedResources; }
    public List<Map<String, Object>> getNearestResources() { return nearestResources; }
    public void setNearestResources(List<Map<String, Object>> nearestResources) { this.nearestResources = nearestResources; }
    public Map<String, Object> getNearestHospital() { return nearestHospital; }
    public void setNearestHospital(Map<String, Object> nearestHospital) { this.nearestHospital = nearestHospital; }
    public Map<String, Object> getNearestFireStation() { return nearestFireStation; }
    public void setNearestFireStation(Map<String, Object> nearestFireStation) { this.nearestFireStation = nearestFireStation; }
    public Map<String, Object> getNearestPoliceStation() { return nearestPoliceStation; }
    public void setNearestPoliceStation(Map<String, Object> nearestPoliceStation) { this.nearestPoliceStation = nearestPoliceStation; }
    public Map<String, Object> getNearestShelter() { return nearestShelter; }
    public void setNearestShelter(Map<String, Object> nearestShelter) { this.nearestShelter = nearestShelter; }
    public List<String> getDispatchAuthorities() { return dispatchAuthorities; }
    public void setDispatchAuthorities(List<String> dispatchAuthorities) { this.dispatchAuthorities = dispatchAuthorities; }
    public String getDispatchPriority() { return dispatchPriority; }
    public void setDispatchPriority(String dispatchPriority) { this.dispatchPriority = dispatchPriority; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
