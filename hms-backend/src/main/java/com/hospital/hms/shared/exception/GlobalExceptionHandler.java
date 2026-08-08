package com.hospital.hms.shared.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.List;

/**
 * Translates exceptions into the standard {@link ErrorResponse} envelope so
 * controllers and services never build error payloads by hand.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ErrorResponse.of("RESOURCE_NOT_FOUND", ex.getMessage(), List.of()));
    }

    @ExceptionHandler(BusinessRuleException.class)
    public ResponseEntity<ErrorResponse> handleBusinessRule(BusinessRuleException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ErrorResponse.of(ex.getCode(), ex.getMessage(), List.of()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        List<String> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(this::formatFieldError)
                .toList();
        // "Request validation failed" alone (with the detail only in the
        // unread `errors` array) left the UI showing a message with no
        // actionable info - fold the field errors into the message itself.
        String message = errors.isEmpty() ? "Request validation failed" : "Request validation failed: " + String.join("; ", errors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ErrorResponse.of("VALIDATION_ERROR", message, errors));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ErrorResponse.of("ACCESS_DENIED", "Access is denied", List.of()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrity(DataIntegrityViolationException ex) {
        log.warn("Data integrity violation", ex);
        // root cause message (e.g. the Postgres constraint name) is far more
        // useful for local debugging than the generic wrapper message, but a
        // handful of constraints are common enough end-user mistakes (not
        // bugs) that they get a plain-language message instead of the raw
        // SQL detail - e.g. Doctor Setup's overlapping-schedule check.
        String detail = rootCauseMessage(ex);
        String friendly = friendlyConstraintMessage(detail);
        String message = friendly != null
                ? friendly
                : "The operation conflicts with an existing record or constraint: " + detail;
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ErrorResponse.of("DATA_INTEGRITY_VIOLATION", message, List.of()));
    }

    /** Plain-language message for known constraint violations the UI can trigger through normal user error, not a bug. Returns null for anything else. */
    private String friendlyConstraintMessage(String detail) {
        if (detail.contains("ex_doctor_availability_overlap")) {
            // Per V27: end_time <= start_time is a valid overnight-spanning window
            // (e.g. 10 PM - 6 AM), not an error - only an actual overlapping window
            // for the same doctor/day hits this constraint now.
            return "This doctor already has a schedule that overlaps this day and time. Adjust the time range, or edit the existing schedule instead of adding a new one.";
        }
        return null;
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuthentication(AuthenticationException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(ErrorResponse.of("AUTHENTICATION_FAILED", ex.getMessage(), List.of()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneric(Exception ex) {
        // This used to swallow the real cause entirely - nothing was logged,
        // and the client only ever saw "An unexpected error occurred", which
        // made every 500 undiagnosable from the browser or the server log.
        // Local/dev only: log the full stack trace AND echo the root cause
        // message back to the client so failures are debuggable without
        // needing to attach a debugger.
        log.error("Unhandled exception handling request", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ErrorResponse.of("INTERNAL_ERROR",
                        "An unexpected error occurred: " + rootCauseMessage(ex), List.of()));
    }

    private String formatFieldError(FieldError fe) {
        return fe.getField() + ": " + fe.getDefaultMessage();
    }

    private String rootCauseMessage(Throwable ex) {
        Throwable cause = ex;
        while (cause.getCause() != null && cause.getCause() != cause) {
            cause = cause.getCause();
        }
        String msg = cause.getMessage();
        return msg != null ? msg : cause.getClass().getSimpleName();
    }
}
