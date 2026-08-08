import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { connectDriverToVehicle, type ConnectDriverParams } from "@/features/vehicles/api/connect";
import { fetchActiveQrCode, regenerateVehicleQr, resolveVehicleByQrCode } from "@/features/vehicles/api/qr";
import {
  createVehicle,
  fetchCurrentAssignment,
  fetchDriverCandidates,
  fetchMechanicCandidates,
  fetchMyOpenAssignment,
  fetchVehicleDetail,
  fetchVehicles,
  searchVehiclesToConnect,
  setVehicleStatus,
  updateVehicle,
  type VehicleInput,
  type VehicleListFilters,
} from "@/features/vehicles/api/vehicles";
import {
  fetchOpenDefectCountsByVehicle,
  fetchVehicleAssignmentHistory,
  fetchVehicleDamageHistory,
  fetchVehicleInspectionHistory,
  fetchVehicleMaintenanceHistory,
  fetchVehicleOpenDefects,
  fetchVehicleStatusHistory,
  fetchVehicleTripHistory,
} from "@/features/vehicles/api/vehicle-history";
import { queryKeys } from "@/lib/query/query-client";
import type { VehicleStatus } from "@/types/domain";

export function useVehicles(companyId: string | null, filters: VehicleListFilters) {
  return useQuery({
    queryKey: [...queryKeys.vehicles(companyId ?? ""), filters],
    queryFn: () => fetchVehicles(companyId as string, filters),
    enabled: !!companyId,
  });
}

export function useVehicleDetail(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicle("_", vehicleId ?? ""),
    queryFn: () => fetchVehicleDetail(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useMechanicCandidates(companyId: string | null) {
  return useQuery({
    queryKey: [...queryKeys.supervisors(companyId ?? ""), "mechanics"],
    queryFn: () => fetchMechanicCandidates(companyId as string),
    enabled: !!companyId,
  });
}

export function useDriverCandidates(companyId: string | null) {
  return useQuery({
    queryKey: [...queryKeys.supervisors(companyId ?? ""), "drivers"],
    queryFn: () => fetchDriverCandidates(companyId as string),
    enabled: !!companyId,
  });
}

export function useCurrentAssignment(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleCurrentAssignment(vehicleId ?? ""),
    queryFn: () => fetchCurrentAssignment(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useMyOpenAssignment(membershipId: string | null) {
  return useQuery({
    queryKey: queryKeys.myVehicleAssignment(membershipId ?? ""),
    queryFn: () => fetchMyOpenAssignment(membershipId as string),
    enabled: !!membershipId,
    staleTime: 10_000,
  });
}

export function useVehicleSearch(companyId: string | null, query: string) {
  return useQuery({
    queryKey: [...queryKeys.vehicles(companyId ?? ""), "connect-search", query],
    queryFn: () => searchVehiclesToConnect(companyId as string, query),
    enabled: !!companyId && query.trim().length > 0,
  });
}

export function useActiveQrCode(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleQr(vehicleId ?? ""),
    queryFn: () => fetchActiveQrCode(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useVehicleStatusHistory(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleStatusHistory(vehicleId ?? ""),
    queryFn: () => fetchVehicleStatusHistory(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useVehicleInspectionHistory(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleInspectionHistory(vehicleId ?? ""),
    queryFn: () => fetchVehicleInspectionHistory(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useVehicleMaintenanceHistory(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleMaintenanceHistory(vehicleId ?? ""),
    queryFn: () => fetchVehicleMaintenanceHistory(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useVehicleDamageHistory(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleDamageHistory(vehicleId ?? ""),
    queryFn: () => fetchVehicleDamageHistory(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useVehicleTripHistory(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleTripHistory(vehicleId ?? ""),
    queryFn: () => fetchVehicleTripHistory(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useVehicleAssignmentHistory(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleAssignmentHistory(vehicleId ?? ""),
    queryFn: () => fetchVehicleAssignmentHistory(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useVehicleOpenDefects(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleOpenDefects(vehicleId ?? ""),
    queryFn: () => fetchVehicleOpenDefects(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useOpenDefectCounts(companyId: string | null) {
  return useQuery({
    queryKey: queryKeys.vehicleOpenDefectCounts(companyId ?? ""),
    queryFn: () => fetchOpenDefectCountsByVehicle(companyId as string),
    enabled: !!companyId,
  });
}

// --- Mutations ---------------------------------------------------------

export function useCreateVehicle(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VehicleInput) => createVehicle(companyId as string, input),
    onSuccess: () => {
      toast.success("Vehicle added to the fleet");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.vehicles(companyId) });
    },
    onError: (error: Error) => toast.error("Couldn't add vehicle", { description: error.message }),
  });
}

function invalidateVehicle(queryClient: ReturnType<typeof useQueryClient>, companyId: string | null, vehicleId: string | undefined) {
  if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.vehicles(companyId) });
  if (vehicleId) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.vehicle("_", vehicleId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.vehicleStatusHistory(vehicleId) });
  }
}

export function useUpdateVehicle(companyId: string | null, vehicleId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<VehicleInput>) => updateVehicle(vehicleId as string, patch),
    onSuccess: () => {
      toast.success("Vehicle updated");
      invalidateVehicle(queryClient, companyId, vehicleId);
    },
    onError: (error: Error) => toast.error("Couldn't save changes", { description: error.message }),
  });
}

export function useSetVehicleStatus(companyId: string | null, vehicleId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ status, reason }: { status: VehicleStatus; reason?: string }) =>
      setVehicleStatus(vehicleId as string, status, reason),
    onSuccess: () => {
      toast.success("Status updated");
      invalidateVehicle(queryClient, companyId, vehicleId);
      if (vehicleId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.vehicleCurrentAssignment(vehicleId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.vehicleAssignmentHistory(vehicleId) });
      }
    },
    onError: (error: Error) => toast.error("Couldn't change status", { description: error.message }),
  });
}

export function useRegenerateQr(vehicleId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => regenerateVehicleQr(vehicleId as string),
    onSuccess: () => {
      toast.success("New QR code generated — the old sticker is no longer valid");
      if (vehicleId) void queryClient.invalidateQueries({ queryKey: queryKeys.vehicleQr(vehicleId) });
    },
    onError: (error: Error) => toast.error("Couldn't generate a new QR code", { description: error.message }),
  });
}

export function useResolveVehicleByQrCode() {
  return useMutation({ mutationFn: (code: string) => resolveVehicleByQrCode(code) });
}

export function useConnectDriverToVehicle(membershipId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: ConnectDriverParams) => connectDriverToVehicle(params),
    onSuccess: (_, params) => {
      if (membershipId) void queryClient.invalidateQueries({ queryKey: queryKeys.myVehicleAssignment(membershipId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.vehicle("_", params.vehicleId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.vehicleAssignmentHistory(params.vehicleId) });
    },
    // No onError toast here — the QR scan workflow shows the critical-defect
    // block and override path inline instead of a generic error toast.
  });
}
