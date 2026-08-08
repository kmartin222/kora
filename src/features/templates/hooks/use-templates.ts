import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createTemplate,
  createTemplateItem,
  createTemplateVersion,
  deleteTemplateItem,
  fetchTemplateDetail,
  fetchTemplateFamilyVersions,
  fetchTemplateItems,
  fetchTemplates,
  reorderTemplateItems,
  updateTemplate,
  updateTemplateItem,
  type TemplateInput,
  type TemplateItemInput,
} from "@/features/templates/api/templates";
import { queryKeys } from "@/lib/query/query-client";

export function useTemplates(companyId: string | null) {
  return useQuery({
    queryKey: queryKeys.inspectionTemplates(companyId ?? ""),
    queryFn: () => fetchTemplates(companyId as string),
    enabled: !!companyId,
  });
}

export function useTemplateDetail(templateId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.inspectionTemplate(templateId ?? ""),
    queryFn: () => fetchTemplateDetail(templateId as string),
    enabled: !!templateId,
  });
}

export function useTemplateFamilyVersions(familyId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.inspectionTemplateFamily(familyId ?? ""),
    queryFn: () => fetchTemplateFamilyVersions(familyId as string),
    enabled: !!familyId,
  });
}

export function useTemplateItems(templateId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.inspectionTemplateItems(templateId ?? ""),
    queryFn: () => fetchTemplateItems(templateId as string),
    enabled: !!templateId,
  });
}

export function useCreateTemplate(companyId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TemplateInput) => createTemplate(input),
    onSuccess: () => {
      toast.success("Template created");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplates(companyId) });
    },
    onError: (error: Error) => toast.error("Couldn't create template", { description: error.message }),
  });
}

function invalidateTemplate(queryClient: ReturnType<typeof useQueryClient>, companyId: string | null, templateId: string | undefined) {
  if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplates(companyId) });
  if (templateId) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplate(templateId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplateItems(templateId) });
  }
}

export function useUpdateTemplate(companyId: string | null, templateId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<TemplateInput>) => updateTemplate(templateId as string, patch),
    onSuccess: () => {
      toast.success("Template updated");
      invalidateTemplate(queryClient, companyId, templateId);
    },
    onError: (error: Error) => toast.error("Couldn't save changes", { description: error.message }),
  });
}

export function useCreateTemplateVersion(companyId: string | null, familyId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (templateId: string) => createTemplateVersion(templateId),
    onSuccess: () => {
      toast.success("New version created — the previous version is preserved for historical inspections");
      if (companyId) void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplates(companyId) });
      if (familyId) void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplateFamily(familyId) });
    },
    onError: (error: Error) => toast.error("Couldn't create a new version", { description: error.message }),
  });
}

export function useCreateTemplateItem(templateId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<TemplateItemInput, "template_id">) => createTemplateItem({ ...input, template_id: templateId }),
    onSuccess: () => {
      toast.success("Checklist item added");
      void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplateItems(templateId) });
    },
    onError: (error: Error) => toast.error("Couldn't add item", { description: error.message }),
  });
}

export function useUpdateTemplateItem(templateId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, patch }: { itemId: string; patch: Partial<TemplateItemInput> }) => updateTemplateItem(itemId, patch),
    onSuccess: () => {
      toast.success("Checklist item updated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplateItems(templateId) });
    },
    onError: (error: Error) => toast.error("Couldn't save item", { description: error.message }),
  });
}

export function useDeleteTemplateItem(templateId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => deleteTemplateItem(itemId),
    onSuccess: () => {
      toast.success("Checklist item removed");
      void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplateItems(templateId) });
    },
    onError: (error: Error) => toast.error("Couldn't remove item", { description: error.message }),
  });
}

export function useReorderTemplateItems(templateId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderedItemIds: string[]) => reorderTemplateItems(templateId, orderedItemIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.inspectionTemplateItems(templateId) });
    },
    onError: (error: Error) => toast.error("Couldn't save the new order", { description: error.message }),
  });
}
