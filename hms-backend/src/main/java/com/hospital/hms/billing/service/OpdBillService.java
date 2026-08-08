// File: hms-backend/src/main/java/com/hospital/hms/billing/service/OpdBillService.java
package com.hospital.hms.billing.service;

import com.hospital.hms.audit.service.AuditLogService;
import com.hospital.hms.audit.util.DiffBuilder;
import com.hospital.hms.billing.dto.*;
import com.hospital.hms.billing.entity.CashRegister;
import com.hospital.hms.billing.entity.Marketer;
import com.hospital.hms.billing.entity.OpdBill;
import com.hospital.hms.billing.entity.OpdBillItem;
import com.hospital.hms.billing.repository.OpdBillItemRepository;
import com.hospital.hms.billing.repository.OpdBillRepository;
import com.hospital.hms.patient.entity.Patient;
import com.hospital.hms.patient.repository.PatientRepository;
import com.hospital.hms.scheduling.entity.Doctor;
import com.hospital.hms.scheduling.repository.DoctorRepository;
import com.hospital.hms.identity.entity.User;
import com.hospital.hms.identity.repository.UserRepository;
import com.hospital.hms.shared.exception.BusinessRuleException;
import com.hospital.hms.shared.exception.ResourceNotFoundException;
import com.hospital.hms.shared.security.CurrentUserProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * OPD Billing's "Patient Info" screen backend: confirm a bill (requires an
 * open cash register), look one up by its friendly bill_no, and the Daily
 * Summary patient-count report.
 */
@Service
public class OpdBillService {

    private final OpdBillRepository bills;
    private final OpdBillItemRepository billItems;
    private final PatientRepository patients;
    private final MarketerService marketerService;
    private final CashRegisterService cashRegisterService;
    private final OpdBillNumberGenerator numberGenerator;
    private final CurrentUserProvider currentUser;
    private final DoctorRepository doctors;
    private final UserRepository users;
    private final AuditLogService auditLog;

    public OpdBillService(OpdBillRepository bills, OpdBillItemRepository billItems, PatientRepository patients,
                           MarketerService marketerService, CashRegisterService cashRegisterService,
                           OpdBillNumberGenerator numberGenerator, CurrentUserProvider currentUser,
                           DoctorRepository doctors, UserRepository users, AuditLogService auditLog) {
        this.bills = bills;
        this.billItems = billItems;
        this.patients = patients;
        this.marketerService = marketerService;
        this.cashRegisterService = cashRegisterService;
        this.numberGenerator = numberGenerator;
        this.currentUser = currentUser;
        this.doctors = doctors;
        this.users = users;
        this.auditLog = auditLog;
    }

    @Transactional
    public OpdBillSummary create(OpdBillRequest req) {
        CashRegister register = cashRegisterService.requireActiveForCurrentUser();

        Patient patient = patients.findByIdAndActiveTrue(UUID.fromString(req.patientId()))
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + req.patientId()));

        Marketer marketer = null;
        if (req.marketerId() != null && !req.marketerId().isBlank()) {
            marketer = marketerService.requireById(UUID.fromString(req.marketerId()));
        }

        OpdBill bill = new OpdBill(patient.getId(), register);
        bill.setMarketer(marketer);
        bill.setBillNo(numberGenerator.generate());

        BigDecimal subTotal = BigDecimal.ZERO;
        List<OpdBillItem> items = new ArrayList<>();
        for (OpdBillItemRequest itemReq : req.items()) {
            UUID doctorId = (itemReq.doctorId() != null && !itemReq.doctorId().isBlank())
                    ? UUID.fromString(itemReq.doctorId()) : null;
            OpdBillItem item = new OpdBillItem(bill, doctorId, itemReq.description(), itemReq.unitPrice(), itemReq.quantity());
            items.add(item);
            subTotal = subTotal.add(item.getLineTotal());
        }

        if (req.discount().compareTo(subTotal) > 0) {
            throw new BusinessRuleException("DISCOUNT_TOO_HIGH", "Discount can't exceed the sub total.");
        }
        BigDecimal netPayable = subTotal.subtract(req.discount());
        if (req.cashReceived().compareTo(netPayable) < 0) {
            throw new BusinessRuleException("INSUFFICIENT_PAYMENT", "Cash received is less than the net payable amount.");
        }

        bill.setSubTotal(subTotal);
        bill.setDiscount(req.discount());
        bill.setNetPayable(netPayable);
        bill.setPaymentMethod(req.paymentMethod());
        bill.setCashReceived(req.cashReceived());
        bill.setChangeAmount(req.cashReceived().subtract(netPayable));

        OpdBill saved = bills.save(bill);
        billItems.saveAll(items);

        DiffBuilder detail = DiffBuilder.start()
                .entered("Patient", patient.getFullName())
                .entered("Items", items.stream().map(OpdBillItem::getDescription).collect(java.util.stream.Collectors.joining(", ")))
                .entered("Net Payable", netPayable)
                .entered("Payment Method", req.paymentMethod());
        auditLog.recordForOpdBill("OPD Billing", "OPD Bill Created", detail.build(),
                patient.getId(), patient.getPatientNumber(), saved.getBillNo());

        return toSummary(saved, items, patient);
    }

    @Transactional(readOnly = true)
    public OpdBillSummary getByBillNo(Long billNo) {
        OpdBill bill = bills.findByBillNo(billNo)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billNo));
        List<OpdBillItem> items = billItems.findAllByBill_Id(bill.getId());
        Patient patient = patients.findByIdAndActiveTrue(bill.getPatientId()).orElse(null);
        return toSummary(bill, items, patient);
    }

    /**
     * Backs the Daily Summary screen: every bill this cashier confirmed on a
     * given day, one row per bill - OPD ID (bill_no), patient name, amount,
     * and the doctor(s) billed on it. Not an aggregate count.
     */
    @Transactional(readOnly = true)
    public List<OpdDailySummary> dailySummary(LocalDate date) {
        ZoneId zone = ZoneId.systemDefault();
        OffsetDateTime dayStart = date.atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime dayEnd = date.plusDays(1).atStartOfDay(zone).toOffsetDateTime();
        List<OpdBill> dayBills = bills.findAllByCreatedByAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                currentUser.requireId(), dayStart, dayEnd);
        if (dayBills.isEmpty()) return List.of();

        List<UUID> billIds = dayBills.stream().map(OpdBill::getId).toList();
        List<OpdBillItem> allItems = billItems.findAllByBill_IdIn(billIds);
        Map<UUID, List<OpdBillItem>> itemsByBill = allItems.stream()
                .collect(Collectors.groupingBy(i -> i.getBill().getId()));

        Set<UUID> doctorIds = allItems.stream().map(OpdBillItem::getDoctorId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<UUID, String> doctorNamesById = doctors.findAllById(doctorIds).stream()
                .collect(Collectors.toMap(Doctor::getId, d -> d.getEmployee().getFullName()));

        Map<UUID, Patient> patientsById = patients.findAllById(dayBills.stream().map(OpdBill::getPatientId).toList())
                .stream().collect(Collectors.toMap(Patient::getId, p -> p));

        return dayBills.stream()
                .sorted(Comparator.comparing(OpdBill::getCreatedAt))
                .map(b -> {
                    String doctorNames = itemsByBill.getOrDefault(b.getId(), List.of()).stream()
                            .map(OpdBillItem::getDoctorId)
                            .filter(Objects::nonNull)
                            .distinct()
                            .map(id -> doctorNamesById.getOrDefault(id, ""))
                            .filter(n -> !n.isBlank())
                            .collect(Collectors.joining(", "));
                    Patient patient = patientsById.get(b.getPatientId());
                    return new OpdDailySummary(
                            b.getBillNo(), patient != null ? patient.getFullName() : "", b.getNetPayable(),
                            doctorNames, b.getStatus());
                })
                .toList();
    }

    private OpdBillSummary toSummary(OpdBill b, List<OpdBillItem> items, Patient patient) {
        String billedByName = b.getCreatedBy() != null
                ? users.findById(b.getCreatedBy()).map(User::getFullName).orElse(null)
                : null;
        return new OpdBillSummary(
                b.getId(), b.getBillNo(), b.getPatientId(),
                patient != null ? patient.getPatientNumber() : null,
                patient != null ? patient.getFullName() : "(patient no longer active)",
                b.getRegister().getId(),
                b.getMarketer() != null ? b.getMarketer().getId() : null,
                b.getMarketer() != null ? b.getMarketer().getName() : null,
                b.getSubTotal(), b.getDiscount(), b.getNetPayable(),
                b.getPaymentMethod(), b.getCashReceived(), b.getChangeAmount(),
                b.getStatus(), b.getCreatedAt(),
                items.stream().map(OpdBillItemSummary::of).toList(),
                billedByName
        );
    }
}
