// File: hms-frontend/src/router.tsx
import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { DashboardPage } from "@/pages/core/DashboardPage";
import { LoginPage } from "@/pages/core/LoginPage";
import { AdminPage } from "@/pages/admin/AdminPage";
import { AdminDepartmentsPage } from "@/pages/admin/AdminDepartmentsPage";
import { AdminDoctorsPage } from "@/pages/admin/AdminDoctorsPage";
import { RegistrationPage } from "@/pages/registration/RegistrationPage";
import { SearchPatientPage } from "@/pages/registration/SearchPatientPage";
import { AppointmentPage } from "@/pages/appointment/AppointmentPage";
import { DoctorsListPage } from "@/pages/appointment/DoctorsListPage";
import { DoctorSetupPage } from "@/pages/appointment/DoctorSetupPage";
import { DailySummaryPage } from "@/pages/appointment/DailySummaryPage";
import { AppointmentReportPage } from "@/pages/appointment/AppointmentReportPage";
import { ScheduleSummaryPage } from "@/pages/appointment/ScheduleSummaryPage";
import { OpdLayout } from "@/components/opd/OpdLayout";
import { OpdPage } from "@/pages/opd/OpdPage";
import { OpdCashCountPage } from "@/pages/opd/OpdCashCountPage";
import { OpdOpenRegisterPage } from "@/pages/opd/OpdOpenRegisterPage";
import { OpdCloseRegisterPage } from "@/pages/opd/OpdCloseRegisterPage";
import { OpdDailySummaryPage } from "@/pages/opd/OpdDailySummaryPage";
import { OpdRefundPage } from "@/pages/opd/OpdRefundPage";
import { DiagLayout } from "@/components/diagnostics/DiagLayout";
import { DiagBillingPage } from "@/pages/diagnostics/DiagBillingPage";
import { DiagCashCountPage } from "@/pages/diagnostics/DiagCashCountPage";
import { DiagOpenRegisterPage } from "@/pages/diagnostics/DiagOpenRegisterPage";
import { DiagCloseRegisterPage } from "@/pages/diagnostics/DiagCloseRegisterPage";
import { DiagDailySummaryPage } from "@/pages/diagnostics/DiagDailySummaryPage";
import { DiagRefundPage } from "@/pages/diagnostics/DiagRefundPage";
import { AdminTestsPage } from "@/pages/admin/AdminTestsPage";
import { AdminRefundsPage } from "@/pages/admin/AdminRefundsPage";
import { BillingPage } from "@/pages/billing/BillingPage";
import { BillingReportPage } from "@/pages/billing/BillingReportPage";
import { InformationPage } from "@/pages/core/InformationPage";
import { ActivityLogPage } from "@/pages/audit/ActivityLogPage";
import { useAuthStore } from "@/store/auth";

/** Guards private routes; redirects to /login when unauthenticated. */
function RequireAuth() {
  const token = useAuthStore((s) => s.accessToken);
  return token ? <Outlet /> : <Navigate to="/login" replace />;
}

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/admin", element: <AdminPage /> },
          { path: "/admin/departments", element: <AdminDepartmentsPage /> },
          { path: "/admin/doctors", element: <AdminDoctorsPage /> },
          { path: "/patients/new", element: <RegistrationPage /> },
          { path: "/patients/search", element: <SearchPatientPage /> },
          { path: "/appointments", element: <AppointmentPage /> },
          { path: "/appointments/doctors", element: <DoctorsListPage /> },
          { path: "/appointments/setup", element: <DoctorSetupPage /> },
          { path: "/appointments/daily-summary", element: <DailySummaryPage /> },
          { path: "/appointments/reports", element: <AppointmentReportPage /> },
          { path: "/appointments/schedule-summary", element: <ScheduleSummaryPage /> },
          {
            path: "/opd",
            element: <OpdLayout />,
            children: [
              { index: true, element: <OpdPage /> },
              { path: "cash-count", element: <OpdCashCountPage /> },
              { path: "open-register", element: <OpdOpenRegisterPage /> },
              { path: "close-register", element: <OpdCloseRegisterPage /> },
              { path: "daily-summary", element: <OpdDailySummaryPage /> },
              { path: "refund", element: <OpdRefundPage /> },
            ],
          },
          {
            path: "/diagnostics",
            element: <DiagLayout />,
            children: [
              { index: true, element: <DiagBillingPage /> },
              { path: "cash-count", element: <DiagCashCountPage /> },
              { path: "open-register", element: <DiagOpenRegisterPage /> },
              { path: "close-register", element: <DiagCloseRegisterPage /> },
              { path: "daily-summary", element: <DiagDailySummaryPage /> },
              { path: "refund", element: <DiagRefundPage /> },
            ],
          },
          { path: "/admin/tests", element: <AdminTestsPage /> },
          { path: "/admin/refunds", element: <AdminRefundsPage /> },
          { path: "/admin/activity-log", element: <ActivityLogPage /> },
          { path: "/billing", element: <BillingPage /> },
          { path: "/billing/report", element: <BillingReportPage /> },
          { path: "/information", element: <InformationPage /> },
        ],
      },
    ],
  },
]);