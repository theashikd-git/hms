package com.hospital.hms.shared.exception;

/** Thrown when a domain/business invariant is violated (maps to HTTP 409). */
public class BusinessRuleException extends RuntimeException {
    private final String code;

    public BusinessRuleException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
