import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { useForm } from "react-hook-form";
import { StatusBadge } from "@/components/domain/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSetVehicleStatus } from "@/features/vehicles/hooks/use-vehicles";
import { vehicleStatusChangeSchema, type VehicleStatusChangeValues } from "@/features/vehicles/schemas";
import { VEHICLE_STATUS_LABELS, VEHICLE_STATUSES, type VehicleStatus } from "@/types/domain";

interface VehicleStatusControlsProps {
  companyId: string;
  vehicleId: string;
  currentStatus: VehicleStatus;
}

/** The "vehicle status controls" page/section — role-gated server-side by
 * set_vehicle_status() to mechanic/dispatcher/supervisor/company_admin.
 * Setting status to available/out_of_service/retired also releases any
 * open driver assignment (handled by the RPC, not this component). */
function VehicleStatusControls({ companyId, vehicleId, currentStatus }: VehicleStatusControlsProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const setStatus = useSetVehicleStatus(companyId, vehicleId);

  const form = useForm<VehicleStatusChangeValues>({
    resolver: zodResolver(vehicleStatusChangeSchema),
    defaultValues: { status: currentStatus, reason: "" },
  });

  async function onSubmit(values: VehicleStatusChangeValues) {
    await setStatus.mutateAsync({ status: values.status, reason: values.reason });
    setIsOpen(false);
    form.reset({ status: values.status, reason: "" });
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">Status</CardTitle>
        <StatusBadge status={currentStatus} />
      </CardHeader>
      <CardContent className="space-y-4">
        {!isOpen ? (
          <Button variant="outline" size="sm" onClick={() => setIsOpen(true)}>
            Change status
          </Button>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {VEHICLE_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {VEHICLE_STATUS_LABELS[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason (recorded in the vehicle's status history)</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={2} placeholder="Why is the status changing?" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={setStatus.isPending}>
                  Save status
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}

export { VehicleStatusControls };
