// File: hms-backend/src/main/java/com/hospital/hms/billing/repository/OpdBillItemRepository.java
package com.hospital.hms.billing.repository;

import com.hospital.hms.billing.entity.OpdBillItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface OpdBillItemRepository extends JpaRepository<OpdBillItem, UUID> {
    List<OpdBillItem> findAllByBill_Id(UUID billId);

    // Bulk fetch for the Daily Summary screen - one query for every bill
    // confirmed that day instead of N+1 per bill.
    List<OpdBillItem> findAllByBill_IdIn(List<UUID> billIds);
}
