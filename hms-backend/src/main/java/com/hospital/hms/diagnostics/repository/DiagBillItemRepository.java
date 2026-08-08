// File: hms-backend/src/main/java/com/hospital/hms/diagnostics/repository/DiagBillItemRepository.java
package com.hospital.hms.diagnostics.repository;

import com.hospital.hms.diagnostics.entity.DiagBillItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface DiagBillItemRepository extends JpaRepository<DiagBillItem, UUID> {
    List<DiagBillItem> findAllByBill_Id(UUID billId);

    // Bulk fetch for the Daily Summary screen - one query for every bill
    // confirmed that day instead of N+1 per bill. test is JOIN FETCHed
    // (unlike billing's doctorId, which needs a separate bulk lookup since
    // it's a cross-module plain UUID) since DiagnosticTest lives in this
    // same module and is a real relationship.
    @Query("SELECT i FROM DiagBillItem i JOIN FETCH i.test WHERE i.bill.id IN :billIds")
    List<DiagBillItem> findAllByBillIdInFetchTest(@Param("billIds") List<UUID> billIds);
}
