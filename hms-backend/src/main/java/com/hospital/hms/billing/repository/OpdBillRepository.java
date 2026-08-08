// File: hms-backend/src/main/java/com/hospital/hms/billing/repository/OpdBillRepository.java
package com.hospital.hms.billing.repository;

import com.hospital.hms.billing.entity.OpdBill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OpdBillRepository extends JpaRepository<OpdBill, UUID> {

    Optional<OpdBill> findByBillNo(Long billNo);

    @Query("SELECT COALESCE(SUM(b.netPayable), 0) FROM OpdBill b WHERE b.register.id = :registerId")
    BigDecimal sumNetPayableByRegisterId(@Param("registerId") UUID registerId);

    long countByRegister_Id(UUID registerId);

    // Daily Summary: "how many patients the cashier served that day" - keyed
    // by createdBy (who confirmed the bill), not by register, since a
    // register could in principle span past midnight.
    List<OpdBill> findAllByCreatedByAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            UUID createdBy, OffsetDateTime fromInclusive, OffsetDateTime toExclusive);
}
