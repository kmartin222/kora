import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { RoleGuard } from "@/components/layout/role-guard";
import { InviteAcceptPage } from "@/pages/auth/invite-accept";
import { LoginPage } from "@/pages/auth/login";
import { BreakdownNewPage } from "@/pages/driver/breakdown-new";
import { DriverBreakdownDetailPage } from "@/pages/driver/breakdown-detail";
import { DriverDashboardPage } from "@/pages/driver/dashboard";
import { DriverHistoryPage } from "@/pages/driver/history";
import { DriverInspectionDetailPage } from "@/pages/driver/inspection-detail";
import { PostTripInspectionPage } from "@/pages/driver/post-trip-inspection";
import { PreTripInspectionPage } from "@/pages/driver/pre-trip-inspection";
import { AdminAuditLogPage } from "@/pages/admin/audit-log";
import { AdminCompanyPage } from "@/pages/admin/company";
import { EmployeeDetailPage } from "@/pages/admin/employee-detail";
import { AdminInspectionTemplatesPage } from "@/pages/admin/inspection-templates";
import { TemplateCreatePage } from "@/pages/admin/template-create";
import { TemplateDetailPage } from "@/pages/admin/template-detail";
import { AdminUserCreatePage } from "@/pages/admin/user-create";
import { AdminUserInvitePage } from "@/pages/admin/user-invite";
import { AdminUsersPage } from "@/pages/admin/users";
import { DispatchAssignmentsPage } from "@/pages/dispatch/assignments";
import { DispatchBreakdownDetailPage } from "@/pages/dispatch/breakdown-detail";
import { DispatchQueuePage } from "@/pages/dispatch/queue";
import { MechanicDashboardPage } from "@/pages/mechanic/dashboard";
import { MechanicInspectionDetailPage } from "@/pages/mechanic/inspection-detail";
import { MechanicInspectionNewPage } from "@/pages/mechanic/inspection-new";
import { MechanicWorkOrderDetailPage } from "@/pages/mechanic/work-order-detail";
import { MechanicWorkOrdersPage } from "@/pages/mechanic/work-orders";
import { PlatformDashboardPage } from "@/pages/platform/dashboard";
import { NotFoundPage } from "@/pages/shared/not-found";
import { OfflinePage } from "@/pages/shared/offline";
import { RoleRedirect } from "@/pages/shared/role-redirect";
import { RouteErrorPage } from "@/pages/shared/route-error";
import { ScanVehiclePage } from "@/pages/shared/scan-vehicle";
import { NotificationsSettingsPage } from "@/pages/settings/notifications";
import { ProfileSettingsPage } from "@/pages/settings/profile";
import { SupervisorDamageReviewDetailPage } from "@/pages/supervisor/damage-review-detail";
import { SupervisorDamageReviewsPage } from "@/pages/supervisor/damage-reviews";
import { SupervisorDashboardPage } from "@/pages/supervisor/dashboard";
import { SupervisorReportsPage } from "@/pages/supervisor/reports";
import { VehicleCreatePage } from "@/pages/vehicles/create";
import { VehicleDetailPage } from "@/pages/vehicles/detail";
import { VehicleListPage } from "@/pages/vehicles/list";
import { VehicleQrPrintPage } from "@/pages/vehicles/qr-print";
import { ROLES } from "@/types/domain";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage />, errorElement: <RouteErrorPage /> },
  { path: "/invite/accept/:token", element: <InviteAcceptPage />, errorElement: <RouteErrorPage /> },
  {
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <RoleRedirect /> },
      { path: "offline", element: <OfflinePage /> },
      {
        path: "driver",
        element: <RoleGuard allowedRoles={["driver"]} />,
        children: [
          { index: true, element: <DriverDashboardPage /> },
          { path: "inspections/post-trip", element: <PostTripInspectionPage /> },
          { path: "inspections/:inspectionId", element: <DriverInspectionDetailPage /> },
          { path: "breakdown/new", element: <BreakdownNewPage /> },
          { path: "breakdown/:breakdownId", element: <DriverBreakdownDetailPage /> },
          { path: "history", element: <DriverHistoryPage /> },
        ],
      },
      {
        path: "mechanic",
        element: <RoleGuard allowedRoles={["mechanic"]} />,
        children: [
          { index: true, element: <MechanicDashboardPage /> },
          { path: "inspections/new", element: <MechanicInspectionNewPage /> },
          { path: "inspections/:inspectionId", element: <MechanicInspectionDetailPage /> },
          { path: "work-orders", element: <MechanicWorkOrdersPage /> },
          { path: "work-orders/:workOrderId", element: <MechanicWorkOrderDetailPage /> },
        ],
      },
      {
        path: "dispatch",
        element: <RoleGuard allowedRoles={["dispatcher", "supervisor", "company_admin"]} />,
        children: [
          { index: true, element: <DispatchQueuePage /> },
          { path: "breakdowns/:breakdownId", element: <DispatchBreakdownDetailPage /> },
          { path: "assignments", element: <DispatchAssignmentsPage /> },
        ],
      },
      {
        path: "supervisor",
        element: <RoleGuard allowedRoles={["supervisor", "company_admin"]} />,
        children: [
          { index: true, element: <SupervisorDashboardPage /> },
          { path: "damage-reviews", element: <SupervisorDamageReviewsPage /> },
          { path: "damage-reviews/:damageReportId", element: <SupervisorDamageReviewDetailPage /> },
          { path: "reports", element: <SupervisorReportsPage /> },
        ],
      },
      {
        path: "admin",
        element: <RoleGuard allowedRoles={["company_admin"]} />,
        children: [
          { path: "company", element: <AdminCompanyPage /> },
          { path: "users", element: <AdminUsersPage /> },
          { path: "users/invite", element: <AdminUserInvitePage /> },
          { path: "users/create", element: <AdminUserCreatePage /> },
          { path: "users/:membershipId", element: <EmployeeDetailPage /> },
          { path: "inspection-templates", element: <AdminInspectionTemplatesPage /> },
          { path: "inspection-templates/new", element: <TemplateCreatePage /> },
          { path: "inspection-templates/:templateId", element: <TemplateDetailPage /> },
          { path: "audit-log", element: <AdminAuditLogPage /> },
        ],
      },
      {
        path: "vehicles",
        element: <RoleGuard allowedRoles={["dispatcher", "mechanic", "supervisor", "company_admin"]} />,
        children: [
          { index: true, element: <VehicleListPage /> },
          { path: "new", element: <VehicleCreatePage /> },
          { path: ":vehicleId", element: <VehicleDetailPage /> },
          { path: ":vehicleId/qr-print", element: <VehicleQrPrintPage /> },
        ],
      },
      {
        path: "scan-vehicle",
        element: <RoleGuard allowedRoles={["driver", "dispatcher", "supervisor", "company_admin"]} />,
        children: [{ index: true, element: <ScanVehiclePage /> }],
      },
      {
        // Broader than the driver-only "driver" section above: a supervisor
        // or company_admin must be able to reach this same page to provide
        // a critical-failure override (see submit_inspection()'s
        // CRITICAL_FAILURE_BLOCK path) — mirrors the scan-vehicle route.
        path: "driver/inspections/pre-trip",
        element: <RoleGuard allowedRoles={["driver", "supervisor", "company_admin"]} />,
        children: [{ index: true, element: <PreTripInspectionPage /> }],
      },
      {
        path: "platform",
        element: <RoleGuard allowedRoles={["super_admin"]} />,
        children: [{ index: true, element: <PlatformDashboardPage /> }],
      },
      {
        path: "settings",
        element: <RoleGuard allowedRoles={[...ROLES]} />,
        children: [
          { path: "profile", element: <ProfileSettingsPage /> },
          { path: "notifications", element: <NotificationsSettingsPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);
