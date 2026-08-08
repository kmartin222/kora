import { FileTextIcon, HistoryIcon, PlusIcon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/domain/empty-state";
import { ErrorMessage } from "@/components/domain/error-message";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { groupTemplatesByFamily } from "@/features/templates/api/templates";
import { useTemplates } from "@/features/templates/hooks/use-templates";
import { INSPECTION_CATEGORY_LABELS, VEHICLE_TYPE_LABELS } from "@/types/domain";

function AdminInspectionTemplatesPage() {
  const { companyId } = useAuth();
  const navigate = useNavigate();
  const { data: templates, isLoading, isError, refetch } = useTemplates(companyId);

  const families = templates ? groupTemplatesByFamily(templates) : [];

  return (
    <PageContainer
      title="Inspection Templates"
      description="The checklists drivers and mechanics see — driver pre-trip, driver post-trip, mechanic morning, and any custom templates you add."
      actions={
        <Button asChild>
          <Link to="/admin/inspection-templates/new">
            <PlusIcon />
            New Template
          </Link>
        </Button>
      }
    >
      {isLoading ? (
        <CardListSkeleton count={3} />
      ) : isError ? (
        <ErrorMessage onRetry={() => void refetch()} />
      ) : families.length === 0 ? (
        <EmptyState icon={FileTextIcon} title="No templates yet" description="Create your first inspection template." />
      ) : (
        <div className="space-y-3">
          {families.map(({ current, versions }) => (
            <Card
              key={current.family_id}
              className="cursor-pointer transition-colors hover:bg-accent/40"
              onClick={() => navigate(`/admin/inspection-templates/${current.id}`)}
            >
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-semibold text-foreground">{current.name}</p>
                    <Badge variant="secondary">{INSPECTION_CATEGORY_LABELS[current.category]}</Badge>
                    {current.vehicle_type && <Badge variant="outline">{VEHICLE_TYPE_LABELS[current.vehicle_type]}</Badge>}
                    <Badge variant={current.is_active ? "success" : "outline"}>{current.is_active ? "Active" : "Inactive"}</Badge>
                    {current.company_id === null && <Badge variant="outline">Platform default</Badge>}
                  </div>
                  {current.description && <p className="text-sm text-muted-foreground">{current.description}</p>}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <HistoryIcon className="size-3.5" />v{current.version}
                  {versions.length > 1 && ` · ${versions.length} versions`}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  );
}

export { AdminInspectionTemplatesPage };
