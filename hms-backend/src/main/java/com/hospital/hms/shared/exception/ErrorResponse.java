package com.hospital.hms.shared.exception;

import java.time.OffsetDateTime;
import java.util.List;

/** Standard error envelope returned by the global exception handler. */
public record ErrorResponse(boolean success, String code, String message,
                            List<String> errors, OffsetDateTime timestamp) {

    public static ErrorResponse of(String code, String message, List<String> errors) {
        return new ErrorResponse(false, code, message, errors, OffsetDateTime.now());
    }
}
