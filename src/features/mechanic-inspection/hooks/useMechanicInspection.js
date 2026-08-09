import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addMedia,
  applyItemAction,
  fetchActiveTemplate,
  fetchDefects,
  fetchDraft,
  fetchHistory,
  fetchInspection,
  fetchReview,
  fetchVehicleStatus,
  fetchWorkOrders,
  recordSupervisorOverride,
  saveInspectionFields,
  saveItemResponse,
  setDriverPreTripStatus,
  setMechanicReadiness,
  startInspection,
  submitInspection,
} from "@/features/mechanic-inspection/api/mechanicInspectionApi";

const keys = {
  template: (category) => ["mechanic-inspection", "template", category],
  draft: (vehicleId) => ["mechanic-inspection", "draft", vehicleId],
  inspection: (id) => ["mechanic-inspection", "inspection", id],
  review: (id) => ["mechanic-inspection", "review", id],
  history: (vehicleId) => ["mechanic-inspection", "history", vehicleId],
  vehicleStatus: (vehicleId) => ["vehicle-status", vehicleId],
  defects: (vehicleId) => ["mongo-defects", vehicleId],
  workOrders: (vehicleId) => ["mongo-work-orders", vehicleId],
};

export function useActiveMechanicTemplate(enabled = true) {
  return useQuery({ queryKey: keys.template("mechanic_readiness"), queryFn: () => fetchActiveTemplate("mechanic_readiness"), enabled, staleTime: 5 * 60_000 });
}

export function useMechanicDraft(vehicleId) {
  return useQuery({ queryKey: keys.draft(vehicleId ?? ""), queryFn: () => fetchDraft(vehicleId), enabled: !!vehicleId });
}

export function useMechanicInspectionById(id) {
  return useQuery({ queryKey: keys.inspection(id ?? ""), queryFn: () => fetchInspection(id), enabled: !!id, staleTime: 0 });
}

export function useMechanicInspectionReview(id) {
  return useQuery({ queryKey: keys.review(id ?? ""), queryFn: () => fetchReview(id), enabled: !!id, staleTime: 0 });
}

export function useMechanicInspectionHistory(vehicleId) {
  return useQuery({ queryKey: keys.history(vehicleId ?? ""), queryFn: () => fetchHistory(vehicleId), enabled: !!vehicleId });
}

export function useVehicleStatus(vehicleId) {
  return useQuery({ queryKey: keys.vehicleStatus(vehicleId ?? ""), queryFn: () => fetchVehicleStatus(vehicleId), enabled: !!vehicleId });
}

export function useMongoDefects(vehicleId) {
  return useQuery({ queryKey: keys.defects(vehicleId ?? ""), queryFn: () => fetchDefects(vehicleId), enabled: !!vehicleId });
}

export function useMongoWorkOrders(vehicleId) {
  return useQuery({ queryKey: keys.workOrders(vehicleId ?? ""), queryFn: () => fetchWorkOrders(vehicleId), enabled: !!vehicleId });
}

export function useStartMechanicInspection() {
  return useMutation({ mutationFn: startInspection });
}

function useInvalidateInspection(id) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: keys.inspection(id) });
    queryClient.invalidateQueries({ queryKey: keys.review(id) });
  };
}

export function useSaveItemResponse(id) {
  const invalidate = useInvalidateInspection(id);
  return useMutation({
    mutationFn: (response) => saveItemResponse(id, response),
    onSuccess: invalidate,
  });
}

export function useSaveInspectionFields(id) {
  const invalidate = useInvalidateInspection(id);
  return useMutation({
    mutationFn: (fields) => saveInspectionFields(id, fields),
    onSuccess: invalidate,
  });
}

export function useAddMedia(id) {
  const invalidate = useInvalidateInspection(id);
  return useMutation({
    mutationFn: (params) => addMedia(id, params),
    onSuccess: invalidate,
  });
}

export function useApplyItemAction(id, vehicleId) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateInspection(id);
  return useMutation({
    mutationFn: (params) => applyItemAction(id, params),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: keys.vehicleStatus(vehicleId) });
      queryClient.invalidateQueries({ queryKey: keys.defects(vehicleId) });
      queryClient.invalidateQueries({ queryKey: keys.workOrders(vehicleId) });
    },
  });
}

export function useSubmitMechanicInspection(id, vehicleId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => submitInspection(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.inspection(id) });
      queryClient.invalidateQueries({ queryKey: keys.vehicleStatus(vehicleId) });
      queryClient.invalidateQueries({ queryKey: keys.history(vehicleId) });
    },
  });
}

export function useSetDriverPreTripStatus(vehicleId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params) => setDriverPreTripStatus(vehicleId, params),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.vehicleStatus(vehicleId) }),
  });
}

export function useSetMechanicReadiness(vehicleId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params) => setMechanicReadiness(vehicleId, params),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.vehicleStatus(vehicleId) }),
  });
}

export function useRecordSupervisorOverride(vehicleId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params) => recordSupervisorOverride(vehicleId, params),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.vehicleStatus(vehicleId) }),
  });
}

export { keys as mechanicInspectionQueryKeys };
