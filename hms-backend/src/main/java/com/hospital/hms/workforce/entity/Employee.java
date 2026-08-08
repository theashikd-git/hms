// File: hms-backend/src/main/java/com/hospital/hms/workforce/entity/Employee.java
package com.hospital.hms.workforce.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * A generic staff record. There's no standalone "Employees" screen yet -
 * DoctorService creates one of these behind the scenes when a doctor is
 * added, since scheduling.doctors is FK'd to workforce.employees. If a
 * non-clinical staff module needs this directly later, the plumbing is
 * already here.
 */
@Entity
@Table(schema = "workforce", name = "employees")
public class Employee extends AuditableEntity {

    @Column(nullable = false)
    private String code;

    @Column(name = "full_name")
    private String fullName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    protected Employee() { }

    public Employee(String code, String fullName, Department department) {
        this.code = code;
        this.fullName = fullName;
        this.department = department;
    }

    public String getCode() { return code; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public Department getDepartment() { return department; }
    public void setDepartment(Department department) { this.department = department; }
}
