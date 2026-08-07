import { useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { PageContainer } from "@/components/layout/page-container";
import { TemplateForm } from "@/features/templates/components/template-form";
import { useCreateTemplate } from "@/features/templates/hooks/use-templates";
import type { TemplateFormValues } from "@/features/templates/schemas";

function TemplateCreatePage() {
  const { companyId } = useAuth();
  const navigate = useNavigate();
  const createTemplate = useCreateTemplate(companyId);

  async function handleSubmit(values: TemplateFormValues) {
    if (!companyId) return;
    const template = await createTemplate.mutateAsync({
      company_id: companyId,
      category: values.category,
      name: values.name,
      description: values.description || null,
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
    navigate(`/admin/inspection-templates/${template.id}`, { replace: true });
  }

  return (
    <PageContainer title="New Inspection Template" description="Add the checklist items once the template is saved.">
      <TemplateForm defaultValues={{}} onSubmit={handleSubmit} submitLabel="Create template" />
    </PageContainer>
  );
}

export { TemplateCreatePage };
