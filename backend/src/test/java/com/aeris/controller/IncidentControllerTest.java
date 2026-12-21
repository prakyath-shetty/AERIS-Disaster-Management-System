package com.aeris.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import com.aeris.model.Incident;
import com.aeris.service.IncidentService;
import com.aeris.security.SosRateLimiter;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

@ExtendWith(MockitoExtension.class)
class IncidentControllerTest {
    @Mock private IncidentService incidentService;
    @Mock private SosRateLimiter sosRateLimiter;
    @InjectMocks private IncidentController controller;

    @Test
    void duplicateReporterCanReadIncidentAndHistory() {
        Incident incident = new Incident();
        incident.setReporterId("first-reporter");
        incident.setReporterIds(List.of("first-reporter", "duplicate-reporter"));
        when(incidentService.getIncident("incident-id")).thenReturn(incident);

        var authentication = citizen("duplicate-reporter");

        assertEquals(200, controller.getIncident("incident-id", authentication).getStatusCode().value());
        assertEquals(200, controller.history("incident-id", authentication).getStatusCode().value());
    }

    @Test
    void unrelatedCitizenCannotReadIncidentOrHistory() {
        Incident incident = new Incident();
        incident.setReporterId("reporter");
        incident.setReporterIds(List.of("reporter"));
        when(incidentService.getIncident("incident-id")).thenReturn(incident);

        var authentication = citizen("unrelated-user");

        assertEquals(403, controller.getIncident("incident-id", authentication).getStatusCode().value());
        assertEquals(403, controller.history("incident-id", authentication).getStatusCode().value());
    }

    private UsernamePasswordAuthenticationToken citizen(String userId) {
        return new UsernamePasswordAuthenticationToken(userId, null,
            List.of(new SimpleGrantedAuthority("ROLE_CITIZEN")));
    }
}
