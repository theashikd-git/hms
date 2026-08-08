// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/repository/DiagRefundRequestRepository.java
package com.hospital.hms.diagnostics.repository;

import com.hospital.hms.diagnostics.entity.DiagRefundRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface DiagRefundRequestRepository extends JpaRepository<DiagRefundRequest, UUID> {

    List<DiagRefundRequest> findAllByStatusOrderByCreatedAtAsc(String status);

    // Deducted from the cashier's Cash Count once approved - see
    // DiagCashRegisterService.cashCount()/close().
    @Query("SELECT COALESCE(SUM(rr.requestedAmount), 0) FROM DiagRefundRequest rr " +
           "WHERE rr.bill.register.id = :registerId AND rr.status = 'approved'")
    BigDecimal sumApprovedByRegisterId(@Param("registerId") UUID registerId);
}
