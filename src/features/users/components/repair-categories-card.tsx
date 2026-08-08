import { XIcon } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useMaintenanceTypes } from "@/features/users/hooks/use-employees";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryKeys } from "@/lib/query/query-client";
import { supabase } from "@/lib/supabase/client";
import type { MaintenanceType, MechanicRepairCategory } from "@/types/database";

interface RepairCategoriesCardProps {
  membershipId: string;
  companyId: string;
  categories: (MechanicRepairCategory & { maintenance_types: Pick<MaintenanceType, "id" | "name"> | null })[];
}

function RepairCategoriesCard({ membershipId, companyId, categories }: RepairCategoriesCardProps) {
  const queryClient = useQueryClient();
  const { data: maintenanceTypes = [] } = useMaintenanceTypes(companyId);
  const assignedIds = new Set(categories.map((c) => c.maintenance_type_id));
  const available = maintenanceTypes.filter((t) => !assignedIds.has(t.id));

  async function addCategory(maintenanceTypeId: string) {
    const { error } = await supabase
      .from("mechanic_repair_categories")
      .insert({ membership_id: membershipId, company_id: companyId, maintenance_type_id: maintenanceTypeId });
    if (error) {
      toast.error("Couldn't add repair category", { description: error.message });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.employeeProfile(membershipId) });
  }

  async function removeCategory(id: string) {
    const { error } = await supabase.from("mechanic_repair_categories").delete().eq("id", id);
    if (error) {
      toast.error("Couldn't remove repair category", { description: error.message });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.employeeProfile(membershipId) });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Approved repair categories</CardTitle>
        <CardDescription>Which maintenance types this mechanic is cleared to perform.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {categories.length === 0 && <p className="text-sm text-muted-foreground">None assigned yet.</p>}
          {categories.map((c) => (
            <Badge key={c.id} variant="outline" className="gap-1 py-1.5 pr-1.5">
              {c.maintenance_types?.name ?? "Unknown"}
              <button
                type="button"
                onClick={() => void removeCategory(c.id)}
                aria-label={`Remove ${c.maintenance_types?.name}`}
                className="rounded-sm p-0.5 hover:bg-accent"
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
        {available.length > 0 && (
          <Select onValueChange={(value) => void addCategory(value)} value="">
            <SelectTrigger className="w-fit min-w-56">
              <SelectValue placeholder="Add a repair category…" />
            </SelectTrigger>
            <SelectContent>
              {available.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </CardContent>
    </Card>
  );
}

export { RepairCategoriesCard };
