package com.aeris.dto;

import jakarta.validation.constraints.NotBlank;

public record AssignmentRequest(@NotBlank String authorityId) {}
