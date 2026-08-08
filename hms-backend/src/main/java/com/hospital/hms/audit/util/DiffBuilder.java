// File: hms-backend/src/main/java/com/hospital/hms/audit/util/DiffBuilder.java
package com.hospital.hms.audit.util;

/**
 * Builds the Activity Log's Log column text - per explicit user request:
 * on create, show what fields were entered; on edit, show what changed.
 * Used by every module's service right before calling AuditLogService.
 */
public final class DiffBuilder {

    private final StringBuilder sb = new StringBuilder();

    private DiffBuilder() {
    }

    public static DiffBuilder start() {
        return new DiffBuilder();
    }

    /** For edits: only appends when the value actually changed. */
    public DiffBuilder changed(String label, Object oldValue, Object newValue) {
        String o = text(oldValue);
        String n = text(newValue);
        if (!o.equals(n)) {
            append(label + " changed from '" + o + "' to '" + n + "'");
        }
        return this;
    }

    /** For creates: appends whenever a value is present. */
    public DiffBuilder entered(String label, Object value) {
        String v = text(value);
        if (!v.isBlank()) {
            append(label + ": " + v);
        }
        return this;
    }

    private void append(String part) {
        if (sb.length() > 0) sb.append("; ");
        sb.append(part);
    }

    private static String text(Object value) {
        return value == null ? "" : value.toString();
    }

    public String build() {
        return sb.length() == 0 ? "No changes" : sb.toString();
    }
}
