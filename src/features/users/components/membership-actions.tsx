import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { useForm } from "react-hook-form";
import { ConfirmDialog } from "@/components/domain/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useApproveMembership,
  useAssignRole,
  useChangeLocation,
  useCompanyLocations,
  useCompanyRoles,
  useReactivateMembership,
  useRejectMembership,
  useSuspendMembership,
  useTerminateMembership,
} from "@/features/users/hooks/use-employees";
import { suspendMembershipSchema, type SuspendMembershipValues } from "@/features/users/schemas";
import { ROLE_LABELS } from "@/types/domain";

interface ActionProps {
  companyId: string;
  membershipId: string;
}

function ApproveButton({ companyId, membershipId }: ActionProps) {
  const approve = useApproveMembership(companyId, membershipId);
  return (
    <Button size="sm" onClick={() => approve.mutate()} disabled={approve.isPending}>
      Approve
    </Button>
  );
}

function RejectButton({ companyId, membershipId }: ActionProps) {
  const reject = useRejectMembership(companyId, membershipId);
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Decline
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Decline this request?"
        description="They'll need a new invitation or invitation code to request access again."
        confirmLabel="Decline request"
        destructive
        onConfirm={async () => { await reject.mutateAsync(); }}
      />
    </>
  );
}

function SuspendButton({ companyId, membershipId }: ActionProps) {
  const [open, setOpen] = React.useState(false);
  const suspend = useSuspendMembership(companyId, membershipId);

  const form = useForm<SuspendMembershipValues>({
    resolver: zodResolver(suspendMembershipSchema),
    defaultValues: { reason: "" },
  });

  async function onSubmit(values: SuspendMembershipValues) {
    await suspend.mutateAsync(values.reason);
    form.reset();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Suspend
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Suspend this employee?</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Why is this account being suspended?" rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" variant="destructive" disabled={form.formState.isSubmitting}>
                Suspend employee
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function ReactivateButton({ companyId, membershipId }: ActionProps) {
  const reactivate = useReactivateMembership(companyId, membershipId);
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Reactivate
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Reactivate this employee?"
        description="They'll immediately regain access to FleetGuard with their previous role and location."
        confirmLabel="Reactivate"
        onConfirm={async () => { await reactivate.mutateAsync(); }}
      />
    </>
  );
}

function TerminateButton({ companyId, membershipId }: ActionProps) {
  const terminate = useTerminateMembership(companyId, membershipId);
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button size="sm" variant="outline" className="text-destructive" onClick={() => setOpen(true)}>
        Terminate
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Terminate this employee?"
        description="This permanently ends their access to FleetGuard. This action is recorded in the audit log and cannot be undone from here."
        confirmLabel="Terminate employee"
        destructive
        onConfirm={async () => { await terminate.mutateAsync(); }}
      />
    </>
  );
}

function AssignRoleDialog({ companyId, membershipId, currentRoleId }: ActionProps & { currentRoleId: string }) {
  const [open, setOpen] = React.useState(false);
  const [roleId, setRoleId] = React.useState(currentRoleId);
  const { data: roles = [] } = useCompanyRoles();
  const assignRole = useAssignRole(companyId, membershipId);

  async function handleSave() {
    await assignRole.mutateAsync(roleId);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Assign role
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign role</DialogTitle>
        </DialogHeader>
        <Select value={roleId} onValueChange={setRoleId}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles
              .filter((r) => r.code !== "super_admin")
              .map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {ROLE_LABELS[r.code]}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button onClick={() => void handleSave()} disabled={assignRole.isPending || roleId === currentRoleId}>
            Save role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChangeLocationDialog({
  companyId,
  membershipId,
  currentLocationId,
}: ActionProps & { currentLocationId: string | null }) {
  const [open, setOpen] = React.useState(false);
  const [locationId, setLocationId] = React.useState(currentLocationId ?? "");
  const { data: locations = [] } = useCompanyLocations(companyId);
  const changeLocation = useChangeLocation(companyId, membershipId);

  async function handleSave() {
    await changeLocation.mutateAsync(locationId || null);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Change location
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change assigned location</DialogTitle>
        </DialogHeader>
        <Select value={locationId} onValueChange={setLocationId}>
          <SelectTrigger>
            <SelectValue placeholder="Choose a location" />
          </SelectTrigger>
          <SelectContent>
            {locations.map((loc) => (
              <SelectItem key={loc.id} value={loc.id}>
                {loc.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button onClick={() => void handleSave()} disabled={changeLocation.isPending || locationId === (currentLocationId ?? "")}>
            Save location
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export {
  ApproveButton,
  RejectButton,
  SuspendButton,
  ReactivateButton,
  TerminateButton,
  AssignRoleDialog,
  ChangeLocationDialog,
};
