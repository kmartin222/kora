import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchActivePreTripTemplate,
  fetchInspectionMedia,
  fetchResponses,
  fetchVehicleAlerts,
  fetchVehicleDamage,
  findInProgressInspection,
  findInProgressInspectionByVehicle,
  saveResponse,
  startInspection,
  submitInspection,
  updateInspectionReadings,
  uploadInspectionPhoto,
  type SaveResponseInput,
  type StartInspectionInput,
  type SubmitInspectionParams,
  type UploadInspectionPhotoParams,
} from "@/features/pretrip/api/pretrip";
import { fetchTemplateItems } from "@/features/templates/api/templates";
import { queryKeys } from "@/lib/query/query-client";

export function useActivePreTripTemplate(companyId: string | null) {
  return useQuery({
    queryKey: queryKeys.activePreTripTemplate(companyId ?? ""),
    queryFn: () => fetchActivePreTripTemplate(companyId as string),
    enabled: !!companyId,
  });
}

export function usePreTripTemplateItems(templateId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.inspectionTemplateItems(templateId ?? ""),
    queryFn: () => fetchTemplateItems(templateId as string),
    enabled: !!templateId,
    staleTime: 5 * 60_000,
  });
}

export function useVehicleAlerts(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleAlerts(vehicleId ?? ""),
    queryFn: () => fetchVehicleAlerts(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useVehicleDamage(vehicleId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicleDamage(vehicleId ?? ""),
    queryFn: () => fetchVehicleDamage(vehicleId as string),
    enabled: !!vehicleId,
  });
}

export function useInProgressInspection(vehicleId: string | undefined, membershipId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.inProgressInspection(vehicleId ?? "", membershipId ?? ""),
    queryFn: () => findInProgressInspection(vehicleId as string, membershipId as string),
    enabled: !!vehicleId && !!membershipId,
  });
}

export function useInProgressInspectionByVehicle(vehicleId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["in-progress-inspection-by-vehicle", vehicleId ?? ""],
    queryFn: () => findInProgressInspectionByVehicle(vehicleId as string),
    enabled: !!vehicleId && enabled,
  });
}

export function useStartInspection() {
  return useMutation({ mutationFn: (input: StartInspectionInput) => startInspection(input) });
}

export function useInspectionResponses(inspectionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.inspectionResponses(inspectionId ?? ""),
    queryFn: () => fetchResponses(inspectionId as string),
    enabled: !!inspectionId,
    staleTime: 0,
  });
}

export function useSaveResponse(inspectionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<SaveResponseInput, "inspectionId">) => saveResponse({ ...input, inspectionId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionResponses(inspectionId) });
    },
  });
}

export function useInspectionMedia(inspectionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.inspectionMedia(inspectionId ?? ""),
    queryFn: () => fetchInspectionMedia(inspectionId as string),
    enabled: !!inspectionId,
    staleTime: 0,
  });
}

export function useUploadInspectionPhoto(inspectionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: Omit<UploadInspectionPhotoParams, "inspectionId">) => uploadInspectionPhoto({ ...params, inspectionId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionMedia(inspectionId) });
    },
  });
}

export function useSubmitInspection() {
  return useMutation({ mutationFn: (params: SubmitInspectionParams) => submitInspection(params) });
}

export function useUpdateInspectionReadings(inspectionId: string) {
  return useMutation({
    mutationFn: (patch: { odometer?: number; engineHours?: number }) => updateInspectionReadings(inspectionId, patch),
  });
}
