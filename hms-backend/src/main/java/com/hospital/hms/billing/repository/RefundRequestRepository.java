// File: hms-backend/src/main/java/com/hospital/hms/billing/repository/RefundRequestRepository.java
package com.hospital.hms.billing.repository;

import com.hospital.hms.billing.entity.RefundRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface RefundRequestRepository extends JpaRepository<RefundRequest, UUID> {

    List<RefundRequest> findAllByStatusOrderByCreatedAtAsc(String status);

    // Deducted from the cashier's Cash Count once approved - see
    // CashRegisterService.cashCount()/close().
    @Query("SELECT COALESCE(SUM(rr.requestedAmount), 0) FROM RefundRequest rr " +
           "WHERE rr.bill.register.id = :registerId AND rr.status = 'approved'")
    BigDecimal sumApprovedByRegisterId(@Param("registerId") UUID registerId);
}
