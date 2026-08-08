package com.hospital.hms.shared.exception;

/** Thrown when a requested aggregate/entity does not exist (maps to HTTP 404). */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
