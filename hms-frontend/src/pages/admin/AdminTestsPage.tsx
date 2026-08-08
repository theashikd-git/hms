// File: hms-frontend/src/pages/AdminTestsPage.tsx
import { AdminTabs } from "@/components/shared/AdminTabs";
import { CrudModulePage } from "@/components/shared/CrudModulePage";
import { money } from "@/lib/money";
import { listDiagnosticTests, createDiagnosticTest, type DiagnosticTestRow } from "@/api/diagBilling";

/**
 * Admin-managed Diagnostics test catalog (name + price), built on the
 * shared CrudModulePage pattern. Entries here are what the Diagnostics
 * Billing "Select Test" search picks from, per user request ("these test
 * will be entry will be from the admin panel").
 */
export function AdminTestsPage() {
  return (
    <div>
      <AdminTabs />
      <CrudModulePage<DiagnosticTestRow>
        title="Tests"
        subtitle="Test catalog selectable on the Diagnostics Billing screen"
        queryKey={["diagnostic-tests"]}
        listFn={() => listDiagnosticTests()}
        createFn={(v) => createDiagnosticTest({ name: v.name, price: Number(v.price) })}
        createLabel="New Test"
        rowKey={(r) => r.id}
        fields={[
          { name: "name", label: "Test name", type: "text", required: true },
          { name: "price", label: "Price", type: "number", required: true },
        ]}
        columns={[
          { key: "id", header: "Id", render: (r) => r.testNumber },
          { key: "name", header: "Name", render: (r) => r.name },
          { key: "price", header: "Price", render: (r) => money(r.price) },
        ]}
        emptyTitle="No tests yet"
        emptyDescription="Add one here, then it's selectable on the Diagnostics Billing screen."
      />
    </div>
  );
}
