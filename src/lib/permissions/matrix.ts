import type { Role } from "@/types/domain";

/**
 * App-layer capability matrix — UX gating only (show/hide/disable). This is
 * NOT the security boundary; Postgres Row Level Security is. See
 * architecture plan §7. Adding a role or capability is a one-line change
 * here, not a sweep through every page.
 */
export const CAPABILITIES = {
  submitDriverInspection: ["driver"],
  fileBreakdownReport: ["driver"],
  submitMechanicalInspection: ["mechanic"],
  manageWorkOrders: ["mechanic", "supervisor", "company_admin"],
  viewBreakdownQueue: ["dispatcher", "supervisor", "company_admin"],
  dispatchMechanic: ["dispatcher", "supervisor", "company_admin"],
  decideDamageReview: ["supervisor", "company_admin"],
  viewFleetOverview: ["supervisor", "company_admin"],
  manageUsers: ["company_admin"],
  manageVehicles: ["company_admin", "supervisor"],
  manageInspectionTemplates: ["company_admin"],
  viewAuditLog: ["supervisor", "company_admin"],
  manageCompanySettings: ["company_admin"],
  managePlatform: ["super_admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof CAPABILITIES;

export function roleCan(role: Role | null | undefined, capability: Capability): boolean {
  if (!role) return false;
  return (CAPABILITIES[capability] as readonly Role[]).includes(role);
}
