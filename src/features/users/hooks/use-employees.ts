import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchMembershipActivity } from "@/features/users/api/audit";
import {
  fetchMaintenanceTypes,
  fetchEmployeeProfileBundle,
  upsertDriverDetail,
  upsertEmployeeDetail,
  upsertMechanicDetail,
} from "@/features/users/api/employee-details";
import {
  fetchPendingInvitations,
  inviteEmployee,
  resetInvitation,
  revokeInvitation,
} from "@/features/users/api/invitations";
import {
  approveMembership,
  assignRole,
  changeLocation,
  fetchCompanyLocations,
  fetchCompanyMembers,
  fetchCompanyRoles,
  fetchMembershipDetail,
  fetchMyMemberships,
  fetchSupervisorCandidates,
  reactivateMembership,
  rejectMembership,
  suspendMembership,
  terminateMembership,
  type EmployeeListFilters,
} from "@/features/users/api/memberships";
import { queryKeys } from "@/lib/query/query-client";
import type { DriverDetail, EmployeeDetail, MechanicDetail } from "@/types/database";
import type { Role } from "@/types/domain";

export function useMyMemberships(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.myMemberships(userId ?? ""),
    queryFn: () => fetchMyMemberships(userId as string),
    enabled: !!userId,
    staleTime: 60_000,
  });
}

export function useCompanyMembers(companyId: string | null, filters: EmployeeListFilters) {
  return useQuery({
    queryKey: [...queryKeys.users(companyId ?? ""), filters],
    queryFn: () => fetchCompanyMembers(companyId as string, filters),
    enabled: !!companyId,
  });
}

export function useMembershipDetail(membershipId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.user("_", membershipId ?? ""),
    queryFn: () => fetchMembershipDetail(membershipId as string),
    enabled: !!membershipId,
  });
}

export function useEmployeeProfileBundle(membershipId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.employeeProfile(membershipId ?? ""),
    queryFn: () => fetchEmployeeProfileBundle(membershipId as string),
    enabled: !!membershipId,
  });
}

export function useCompanyRoles() {
  return useQuery({ queryKey: queryKeys.roles(), queryFn: fetchCompanyRoles, staleTime: 10 * 60_000 });
}

export function useCompanyLocations(companyId: string | null) {
  return useQuery({
    queryKey: queryKeys.locations(companyId ?? ""),
    queryFn: () => fetchCompanyLocations(companyId as string),
    enabled: !!companyId,
  });
}

export function useSupervisorCandidates(companyId: string | null) {
  return useQuery({
    queryKey: queryKeys.supervisors(companyId ?? ""),
    queryFn: () => fetchSupervisorCandidates(companyId as string),
    enabled: !!companyId,
  });
}

export function useMaintenanceTypes(companyId: string | null) {
  return useQuery({
    queryKey: queryKeys.maintenanceTypes(companyId ?? ""),
    queryFn: () => fetchMaintenanceTypes(companyId as string),
    enabled: !!companyId,
  });
}

export function usePendingInvitations(companyId: string | null) {
  return useQuery({
    queryKey: queryKeys.invitations(companyId ?? ""),
    queryFn: () => fetchPendingInvitations(companyId as string),
    enabled: !!companyId,
  });
}

export function useMembershipActivity(membershipId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.membershipActivity(membershipId ?? ""),
    queryFn: () => fetchMembershipActivity(membershipId as string),
    enabled: !!membershipId,
  });
}

// --- Mutations ---------------------------------------------------------

function useMembershipMutation(
  companyId: string | null,
  membershipId: string | undefined,
  mutationFn: () => Promise<unknown>,
  successMessage: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      toast.success(successMessage);
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.users(companyId) });
      if (membershipId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.user("_", membershipId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.membershipActivity(membershipId) });
      }
    },
    onError: (error: Error) => toast.error("That didn't go through", { description: error.message }),
  });
}

export function useApproveMembership(companyId: string | null, membershipId: string | undefined) {
  return useMembershipMutation(companyId, membershipId, () => approveMembership(membershipId as string), "Employee approved");
}

export function useRejectMembership(companyId: string | null, membershipId: string | undefined) {
  return useMembershipMutation(companyId, membershipId, () => rejectMembership(membershipId as string), "Request declined");
}

export function useSuspendMembership(companyId: string | null, membershipId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => suspendMembership(membershipId as string, reason),
    onSuccess: () => {
      toast.success("Employee suspended");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.users(companyId) });
      if (membershipId) void queryClient.invalidateQueries({ queryKey: queryKeys.user("_", membershipId) });
    },
    onError: (error: Error) => toast.error("Couldn't suspend employee", { description: error.message }),
  });
}

export function useReactivateMembership(companyId: string | null, membershipId: string | undefined) {
  return useMembershipMutation(companyId, membershipId, () => reactivateMembership(membershipId as string), "Employee reactivated");
}

export function useTerminateMembership(companyId: string | null, membershipId: string | undefined) {
  return useMembershipMutation(companyId, membershipId, () => terminateMembership(membershipId as string), "Employee terminated");
}

export function useAssignRole(companyId: string | null, membershipId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roleId: string) => assignRole(membershipId as string, roleId),
    onSuccess: () => {
      toast.success("Role updated");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.users(companyId) });
      if (membershipId) void queryClient.invalidateQueries({ queryKey: queryKeys.user("_", membershipId) });
    },
    onError: (error: Error) => toast.error("Couldn't change role", { description: error.message }),
  });
}

export function useChangeLocation(companyId: string | null, membershipId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (locationId: string | null) => changeLocation(membershipId as string, locationId),
    onSuccess: () => {
      toast.success("Location updated");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.users(companyId) });
      if (membershipId) void queryClient.invalidateQueries({ queryKey: queryKeys.user("_", membershipId) });
    },
    onError: (error: Error) => toast.error("Couldn't change location", { description: error.message }),
  });
}

export function useInviteEmployee(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, role }: { email: string; role: Role }) => inviteEmployee(companyId as string, email, role),
    onSuccess: () => {
      toast.success("Invitation sent");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.invitations(companyId) });
    },
    onError: (error: Error) => toast.error("Couldn't send invitation", { description: error.message }),
  });
}

export function useResetInvitation(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) => resetInvitation(invitationId),
    onSuccess: () => {
      toast.success("Invitation reset — a new link was generated");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.invitations(companyId) });
    },
    onError: (error: Error) => toast.error("Couldn't reset invitation", { description: error.message }),
  });
}

export function useRevokeInvitation(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) => revokeInvitation(invitationId),
    onSuccess: () => {
      toast.success("Invitation revoked");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.invitations(companyId) });
    },
    onError: (error: Error) => toast.error("Couldn't revoke invitation", { description: error.message }),
  });
}

export function useUpsertEmployeeDetail(companyId: string, membershipId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Omit<EmployeeDetail, "id" | "membership_id" | "company_id">>) =>
      upsertEmployeeDetail(membershipId, companyId, patch),
    onSuccess: () => {
      toast.success("Profile updated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.employeeProfile(membershipId) });
    },
    onError: (error: Error) => toast.error("Couldn't save changes", { description: error.message }),
  });
}

export function useUpsertDriverDetail(companyId: string, membershipId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Omit<DriverDetail, "id" | "membership_id" | "company_id">>) =>
      upsertDriverDetail(membershipId, companyId, patch),
    onSuccess: () => {
      toast.success("Driver profile updated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.employeeProfile(membershipId) });
    },
    onError: (error: Error) => toast.error("Couldn't save changes", { description: error.message }),
  });
}

export function useUpsertMechanicDetail(companyId: string, membershipId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<Omit<MechanicDetail, "id" | "membership_id" | "company_id">>) =>
      upsertMechanicDetail(membershipId, companyId, patch),
    onSuccess: () => {
      toast.success("Mechanic profile updated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.employeeProfile(membershipId) });
    },
    onError: (error: Error) => toast.error("Couldn't save changes", { description: error.message }),
  });
}
