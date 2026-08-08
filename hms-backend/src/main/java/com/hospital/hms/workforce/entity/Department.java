// File: hms-backend/src/main/java/com/hospital/hms/workforce/entity/Department.java
package com.hospital.hms.workforce.entity;

import com.hospital.hms.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(schema = "workforce", name = "departments")
public class Department extends AuditableEntity {

    // Plain sequential id (1, 2, 3...) shown in Admin > Departments instead
    // of the internal UUID - same idea as scheduling.Doctor's doctorNumber (V14).
    @Column(name = "department_number", nullable = false, unique = true)
    private Long departmentNumber;

    @Column(nullable = false)
    private String name;

    protected Department() { }

    public Department(String name) {
        this.name = name;
    }

    public Long getDepartmentNumber() { return departmentNumber; }
    public void setDepartmentNumber(Long departmentNumber) { this.departmentNumber = departmentNumber; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}
