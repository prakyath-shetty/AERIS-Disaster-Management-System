package com.aeris.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record StatusUpdateRequest(
    @NotBlank @Pattern(regexp = "(?i)PENDING|RESPONDING|RESOLVED") String status,
    @Size(max = 5000) String authorityNote
) {}
