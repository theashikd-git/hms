package com.hospital.hms.identity.dto;

public record AuthResponse(String accessToken, String refreshToken, UserSummary user) {
}
