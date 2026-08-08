// File: hms-frontend/src/pages/AdminDepartmentsPage.tsx
import { AdminTabs } from "@/components/shared/AdminTabs";
import { CrudModulePage } from "@/components/shared/CrudModulePage";
import { listDepartments, createDepartment, type DepartmentRow } from "@/api/appointments";

export function AdminDepartmentsPage() {
  return (
    <div>
      <AdminTabs />
      <CrudModulePage<DepartmentRow>
        title="Departments"
        subtitle="Hospital departments doctors belong to"
        queryKey={["departments"]}
        listFn={listDepartments}
        createFn={createDepartment}
        createLabel="New Department"
        rowKey={(r) => r.id}
        fields={[{ name: "name", label: "Department name", type: "text", required: true }]}
        columns={[
          { key: "id", header: "Id", render: (r) => r.departmentNumber },
          { key: "name", header: "Name", render: (r) => r.name },
        ]}
        emptyTitle="No departments yet"
        emptyDescription="Add one here, then it's selectable when adding a doctor in the Doctors tab."
      />
    </div>
  );
}
