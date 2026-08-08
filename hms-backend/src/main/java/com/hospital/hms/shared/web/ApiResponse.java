package com.hospital.hms.shared.web;

import java.time.OffsetDateTime;

/**
 * Standard success envelope for all API responses.
 */
public record ApiResponse<T>(boolean success, String message, T data, OffsetDateTime timestamp) {

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, "OK", data, OffsetDateTime.now());
    }

    public static <T> ApiResponse<T> ok(T data, String message) {
        return new ApiResponse<>(true, message, data, OffsetDateTime.now());
    }
}
