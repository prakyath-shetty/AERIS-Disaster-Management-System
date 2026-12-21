package com.aeris.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {
    public record RegisterRequest(
        @NotBlank @Size(max = 200) String name,
        @NotBlank @Size(max = 30) String phone,
        @Email @Size(max = 254) String email,
        @NotBlank @Size(min = 8, max = 200) String password,
        @Size(max = 30) String department,
        @Size(max = 20) String role
    ) {}

    public record LoginRequest(
        @Email @NotBlank String email,
        @NotBlank String password
    ) {}
}
