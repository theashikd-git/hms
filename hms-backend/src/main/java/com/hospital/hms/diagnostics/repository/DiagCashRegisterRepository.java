// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/repository/DiagCashRegisterRepository.java
package com.hospital.hms.diagnostics.repository;

import com.hospital.hms.diagnostics.entity.DiagCashRegister;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DiagCashRegisterRepository extends JpaRepository<DiagCashRegister, UUID> {
    Optional<DiagCashRegister> findByCreatedByAndStatus(UUID createdBy, String status);

    // Cash-handover receiving (V20): blocks opening a new register while a
    // previous one is closed but not yet received by Billing & Account.
    boolean existsByCreatedByAndStatusAndReceivedAtIsNull(UUID createdBy, String status);

    // Billing & Account's pending-handovers queue.
    List<DiagCashRegister> findAllByStatusAndReceivedAtIsNullOrderByClosedAtAsc(String status);

    // Billing & Account's Daily Report: every handover received on a given day.
    List<DiagCashRegister> findAllByReceivedAtGreaterThanEqualAndReceivedAtLessThanOrderByReceivedAtAsc(
            OffsetDateTime fromInclusive, OffsetDateTime toExclusive);
}
