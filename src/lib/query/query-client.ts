import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

/**
 * Query key factory — keeps every feature's keys namespaced by company so a
 * company switch (future multi-company support) can invalidate a whole slice
 * of the cache in one call. See architecture plan §11 and §17.
 */
export const queryKeys = {
  all: (companyId: string) => [companyId] as const,
  vehicles: (companyId: string) => [companyId, "vehicles"] as const,
  vehicle: (companyId: string, vehicleId: string) => [companyId, "vehicles", vehicleId] as const,
  vehicleStatusHistory: (vehicleId: string) => ["vehicle-history", vehicleId, "status"] as const,
  vehicleInspectionHistory: (vehicleId: string) => ["vehicle-history", vehicleId, "inspections"] as const,
  vehicleMaintenanceHistory: (vehicleId: string) => ["vehicle-history", vehicleId, "maintenance"] as const,
  vehicleDamageHistory: (vehicleId: string) => ["vehicle-history", vehicleId, "damage"] as const,
  vehicleTripHistory: (vehicleId: string) => ["vehicle-history", vehicleId, "trips"] as const,
  vehicleAssignmentHistory: (vehicleId: string) => ["vehicle-history", vehicleId, "assignments"] as const,
  vehicleCurrentAssignment: (vehicleId: string) => ["vehicle-history", vehicleId, "current-assignment"] as const,
  vehicleOpenDefects: (vehicleId: string) => ["vehicle-history", vehicleId, "open-defects"] as const,
  vehicleOpenDefectCounts: (companyId: string) => [companyId, "vehicles", "open-defect-counts"] as const,
  vehicleQr: (vehicleId: string) => ["vehicle-qr", vehicleId] as const,
  myVehicleAssignment: (membershipId: string) => ["my-vehicle-assignment", membershipId] as const,
  inspections: (companyId: string) => [companyId, "inspections"] as const,
  inspection: (companyId: string, inspectionId: string) =>
    [companyId, "inspections", inspectionId] as const,
  workOrders: (companyId: string) => [companyId, "work-orders"] as const,
  breakdowns: (companyId: string) => [companyId, "breakdowns"] as const,
  damageReports: (companyId: string) => [companyId, "damage-reports"] as const,
  users: (companyId: string) => [companyId, "users"] as const,
  user: (companyId: string, membershipId: string) => [companyId, "users", membershipId] as const,
  employeeProfile: (membershipId: string) => ["employee-profile", membershipId] as const,
  membershipActivity: (membershipId: string) => ["membership-activity", membershipId] as const,
  myMemberships: (userId: string) => ["my-memberships", userId] as const,
  roles: () => ["roles"] as const,
  locations: (companyId: string) => [companyId, "locations"] as const,
  supervisors: (companyId: string) => [companyId, "supervisors"] as const,
  maintenanceTypes: (companyId: string) => [companyId, "maintenance-types"] as const,
  invitations: (companyId: string) => [companyId, "invitations"] as const,
  notifications: (companyId: string, userId: string) =>
    [companyId, "notifications", userId] as const,
  auditLog: (companyId: string) => [companyId, "audit-log"] as const,
  inspectionTemplates: (companyId: string) => [companyId, "inspection-templates"] as const,
  inspectionTemplate: (templateId: string) => ["inspection-template", templateId] as const,
  inspectionTemplateFamily: (familyId: string) => ["inspection-template-family", familyId] as const,
  inspectionTemplateItems: (templateId: string) => ["inspection-template", templateId, "items"] as const,
  activePreTripTemplate: (companyId: string) => [companyId, "active-pre-trip-template"] as const,
  vehicleAlerts: (vehicleId: string) => ["vehicle-history", vehicleId, "alerts"] as const,
  vehicleDamage: (vehicleId: string) => ["vehicle-history", vehicleId, "damage-review"] as const,
  inProgressInspection: (vehicleId: string, membershipId: string) =>
    ["in-progress-inspection", vehicleId, membershipId] as const,
  inspectionResponses: (inspectionId: string) => ["inspection", inspectionId, "responses"] as const,
  inspectionMedia: (inspectionId: string) => ["inspection", inspectionId, "media"] as const,
};
