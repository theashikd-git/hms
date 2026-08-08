// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/repository/DiagBillRepository.java
package com.hospital.hms.diagnostics.repository;

import com.hospital.hms.diagnostics.entity.DiagBill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DiagBillRepository extends JpaRepository<DiagBill, UUID> {

    Optional<DiagBill> findByDiagId(Long diagId);

    @Query("SELECT COALESCE(SUM(b.netPayable), 0) FROM DiagBill b WHERE b.register.id = :registerId")
    BigDecimal sumNetPayableByRegisterId(@Param("registerId") UUID registerId);

    long countByRegister_Id(UUID registerId);

    // Daily Summary: keyed by createdBy (who confirmed the bill), same as
    // billing.OpdBillRepository's equivalent method.
    List<DiagBill> findAllByCreatedByAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            UUID createdBy, OffsetDateTime fromInclusive, OffsetDateTime toExclusive);
}
