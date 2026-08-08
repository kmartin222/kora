import { HistoryIcon, PencilIcon } from "lucide-react";
import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { ConfirmDialog } from "@/components/domain/confirm-dialog";
import { ErrorMessage } from "@/components/domain/error-message";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TemplateForm } from "@/features/templates/components/template-form";
import { TemplateItemList } from "@/features/templates/components/template-item-list";
import {
  useCreateTemplateVersion,
  useTemplateDetail,
  useTemplateFamilyVersions,
  useTemplateItems,
  useUpdateTemplate,
} from "@/features/templates/hooks/use-templates";
import type { TemplateFormValues } from "@/features/templates/schemas";
import { INSPECTION_CATEGORY_LABELS, VEHICLE_TYPE_LABELS } from "@/types/domain";

function TemplateDetailPage() {
  const { templateId } = useParams<{ templateId: string }>();
  const { companyId } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = React.useState(false);
  const [confirmVersionOpen, setConfirmVersionOpen] = React.useState(false);

  const { data: template, isLoading, isError, refetch } = useTemplateDetail(templateId);
  const { data: items = [] } = useTemplateItems(templateId);
  const { data: versions = [] } = useTemplateFamilyVersions(template?.family_id);
  const updateTemplate = useUpdateTemplate(companyId, templateId);
  const createVersion = useCreateTemplateVersion(companyId, template?.family_id);

  if (isLoading) {
    return (
      <PageContainer title="Template">
        <CardListSkeleton />
      </PageContainer>
    );
  }

  if (isError || !template || !templateId) {
    return (
      <PageContainer title="Template">
        <ErrorMessage title="Couldn't load this template" onRetry={() => void refetch()} />
      </PageContainer>
    );
  }

  const isCurrent = template.is_active;
  const canEditItems = isCurrent;

  return (
    <PageContainer
      title={template.name}
      description={INSPECTION_CATEGORY_LABELS[template.category]}
      actions={
        <div className="flex gap-2">
          {!isCurrent && (
            <Badge variant="outline" className="self-center">
              Historical version — read only
            </Badge>
          )}
          {isCurrent && (
            <Button variant="outline" size="sm" onClick={() => setIsEditing((v) => !v)}>
              <PencilIcon />
              {isEditing ? "Cancel edit" : "Edit template"}
            </Button>
          )}
          <Button size="sm" onClick={() => setConfirmVersionOpen(true)} disabled={createVersion.isPending}>
            <HistoryIcon />
            Create new version
          </Button>
        </div>
      }
    >
      <Card>
        <CardHeader className="flex-row flex-wrap items-center gap-2">
          <Badge variant={template.is_active ? "success" : "outline"}>{template.is_active ? "Active" : "Inactive"}</Badge>
          <Badge variant="secondary">v{template.version}</Badge>
          {template.vehicle_type && <Badge variant="outline">{VEHICLE_TYPE_LABELS[template.vehicle_type]}</Badge>}
          {template.company_id === null && <Badge variant="outline">Platform default</Badge>}
          <span className="text-sm text-muted-foreground">Effective {template.effective_date}</span>
        </CardHeader>
        {template.description && (
          <CardContent>
            <p className="text-sm text-muted-foreground">{template.description}</p>
          </CardContent>
        )}
      </Card>

      {versions.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Version history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {versions.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => navigate(`/admin/inspection-templates/${v.id}`)}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent/60 disabled:pointer-events-none"
                disabled={v.id === templateId}
              >
                <span className={v.id === templateId ? "font-semibold text-foreground" : "text-muted-foreground"}>
                  Version {v.version} {v.id === templateId && "(viewing)"}
                </span>
                <Badge variant={v.is_active ? "success" : "outline"} className="text-[10px]">
                  {v.is_active ? "Active" : "Historical"}
                </Badge>
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      {isEditing && isCurrent ? (
        <TemplateForm
          submitLabel="Save changes"
          defaultValues={{
            name: template.name,
            description: template.description ?? "",
            category: template.category,
            custom_type_label: template.custom_type_label ?? "",
            vehicle_type: template.vehicle_type ?? undefined,
            performed_by_role: template.performed_by_role ?? undefined,
            effective_date: template.effective_date,
            completion_rule: template.completion_rule,
            requires_signature: template.requires_signature,
            requires_gps: template.requires_gps,
            requires_photos: template.requires_photos,
            requires_video: template.requires_video,
            allow_supervisor_override: template.allow_supervisor_override,
            supervisor_override_rules: template.supervisor_override_rules ?? "",
            is_active: template.is_active,
          }}
          onSubmit={async (values: TemplateFormValues) => {
            await updateTemplate.mutateAsync({
              name: values.name,
              description: values.description || null,
              category: values.category,
              vehicle_type: values.vehicle_type || null,
              performed_by_role: values.category === "custom" ? values.performed_by_role || null : null,
              custom_type_label: values.category === "custom" ? values.custom_type_label || null : null,
              effective_date: values.effective_date,
              completion_rule: values.completion_rule,
              requires_signature: values.requires_signature,
              requires_gps: values.requires_gps,
              requires_photos: values.requires_photos,
              requires_video: values.requires_video,
              allow_supervisor_override: values.allow_supervisor_override,
              supervisor_override_rules: values.supervisor_override_rules || null,
              is_active: values.is_active,
            });
            setIsEditing(false);
          }}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Requirements</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 text-sm">
            <Badge variant={template.requires_signature ? "secondary" : "outline"}>Signature {template.requires_signature ? "required" : "not required"}</Badge>
            <Badge variant={template.requires_gps ? "secondary" : "outline"}>GPS {template.requires_gps ? "required" : "not required"}</Badge>
            <Badge variant={template.requires_photos ? "secondary" : "outline"}>Photos {template.requires_photos ? "required" : "not required"}</Badge>
            <Badge variant={template.requires_video ? "secondary" : "outline"}>Video {template.requires_video ? "required" : "not required"}</Badge>
          </CardContent>
          {template.allow_supervisor_override && template.supervisor_override_rules && (
            <CardContent className="pt-0 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Supervisor override: </span>
              {template.supervisor_override_rules}
            </CardContent>
          )}
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Checklist items</CardTitle>
        </CardHeader>
        <CardContent>
          <TemplateItemList templateId={templateId} items={items} canEdit={canEditItems} />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmVersionOpen}
        onOpenChange={setConfirmVersionOpen}
        title="Create a new version?"
        description="This clones the current checklist into a new, editable version and makes it the active one. This version's items become read-only, and every inspection already submitted against it keeps showing exactly what was asked at the time."
        confirmLabel="Create new version"
        onConfirm={async () => {
          const newId = await createVersion.mutateAsync(templateId);
          navigate(`/admin/inspection-templates/${newId}`, { replace: true });
        }}
      />
    </PageContainer>
  );
}

export { TemplateDetailPage };
