import { CheckCircle2Icon, MapPinIcon, QrCodeIcon, SearchIcon, ShieldAlertIcon, UserIcon } from "lucide-react";
import * as React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { EmptyState } from "@/components/domain/empty-state";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { isCriticalDefectBlock } from "@/features/vehicles/api/connect";
import { QrScanner } from "@/features/vehicles/components/qr-scanner";
import {
  useConnectDriverToVehicle,
  useDriverCandidates,
  useResolveVehicleByQrCode,
  useVehicleDetail,
  useVehicleOpenDefects,
  useVehicleSearch,
} from "@/features/vehicles/hooks/use-vehicles";
import { getCurrentPositionSafe } from "@/lib/geolocation";
import { displayName, initials } from "@/lib/format";
import { VEHICLE_STATUS_LABELS } from "@/types/domain";

type Step = "identify" | "confirm" | "success";

/**
 * The mobile QR-scanning workflow: identify a vehicle (camera scan or manual
 * search), confirm its details and the signed-in driver, run the
 * availability/critical-defect/out-of-service checks, connect, and hand off
 * to a required pre-trip inspection. All the actual checks are re-verified
 * server-side by connect_driver_to_vehicle() (supabase/migrations/
 * 20260101000021_fleet_management.sql) — this page's job is to surface them
 * clearly and offer the supervisor-override path when they block.
 */
function ScanVehiclePage() {
  const { companyId, role, profile, membership } = useAuth();
  const [step, setStep] = React.useState<Step>("identify");
  const [selectedVehicleId, setSelectedVehicleId] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [overrideReason, setOverrideReason] = React.useState("");
  const [selectedDriverId, setSelectedDriverId] = React.useState<string>(membership?.id ?? "");
  const [locationNote, setLocationNote] = React.useState("Requesting location…");

  const isDriver = role === "driver";
  const canOverride = role === "supervisor" || role === "company_admin";

  const resolveByCode = useResolveVehicleByQrCode();
  const { data: vehicle, isLoading: vehicleLoading } = useVehicleDetail(selectedVehicleId ?? undefined);
  const { data: openDefects = [] } = useVehicleOpenDefects(selectedVehicleId ?? undefined);
  const { data: searchResults = [] } = useVehicleSearch(companyId, searchQuery);
  const { data: driverCandidates = [] } = useDriverCandidates(canOverride ? companyId : null);
  const connect = useConnectDriverToVehicle(membership?.id ?? null);

  const criticalDefects = openDefects.filter((d) => d.severity === "critical");
  const isBlockedByCritical = isCriticalDefectBlock(connect.error) || (criticalDefects.length > 0 && !connect.data);

  React.useEffect(() => {
    if (step !== "confirm") return;
    let cancelled = false;
    getCurrentPositionSafe().then((pos) => {
      if (cancelled) return;
      setLocationNote(pos ? `Location captured (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})` : "Location unavailable — continuing without it");
    });
    return () => {
      cancelled = true;
    };
  }, [step]);

  function selectVehicle(id: string) {
    setSelectedVehicleId(id);
    setOverrideReason("");
    connect.reset();
    setStep("confirm");
  }

  async function handleScanDetect(code: string) {
    if (resolveByCode.isPending) return;
    const result = await resolveByCode.mutateAsync(code).catch(() => null);
    if (result) selectVehicle(result.id);
  }

  async function handleConnect() {
    if (!selectedVehicleId) return;
    const pos = await getCurrentPositionSafe();
    await connect.mutateAsync({
      vehicleId: selectedVehicleId,
      gpsLat: pos?.lat,
      gpsLng: pos?.lng,
      connectedVia: "qr_scan",
      overrideReason: canOverride && overrideReason.trim() ? overrideReason.trim() : null,
      driverMembershipId: canOverride ? selectedDriverId || null : null,
    });
    setStep("success");
  }

  function reset() {
    setSelectedVehicleId(null);
    setSearchQuery("");
    setOverrideReason("");
    connect.reset();
    setStep("identify");
  }

  if (step === "success" && connect.data) {
    return (
      <PageContainer title="Connected">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <CheckCircle2Icon className="size-12 text-success" />
            <div className="space-y-1">
              <p className="text-lg font-semibold text-foreground">
                Connected to Unit {vehicle?.unit_number}
                {connect.data.override_applied && " (critical defect overridden)"}
              </p>
              <p className="text-sm text-muted-foreground">
                {connect.data.requires_pre_trip_inspection
                  ? "A pre-trip inspection is required before this vehicle can be driven."
                  : "You're connected to this vehicle."}
              </p>
            </div>
            <div className="flex gap-2">
              {connect.data.requires_pre_trip_inspection && isDriver && (
                <Button asChild>
                  <Link to="/driver/inspections/pre-trip">Start pre-trip inspection</Link>
                </Button>
              )}
              <Button variant="outline" onClick={reset}>
                Scan another vehicle
              </Button>
            </div>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (step === "confirm" && selectedVehicleId) {
    return (
      <PageContainer title="Confirm vehicle">
        {vehicleLoading || !vehicle ? (
          <p className="text-sm text-muted-foreground">Loading vehicle…</p>
        ) : (
          <>
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-base">Unit {vehicle.unit_number}</CardTitle>
                <StatusBadge status={vehicle.status} />
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="text-muted-foreground">{[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ")}</p>
                {vehicle.vin && <p className="font-mono text-xs text-muted-foreground">VIN {vehicle.vin}</p>}
                {vehicle.license_plate && (
                  <p className="text-xs text-muted-foreground">
                    Plate {vehicle.license_plate} {vehicle.plate_state}
                  </p>
                )}
                <p className="inline-flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
                  <MapPinIcon className="size-3.5" />
                  {locationNote}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Driver</CardTitle>
              </CardHeader>
              <CardContent>
                {canOverride ? (
                  <div className="space-y-1.5">
                    <Label>Connect this vehicle to</Label>
                    <Select value={selectedDriverId} onValueChange={setSelectedDriverId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a driver" />
                      </SelectTrigger>
                      <SelectContent>
                        {driverCandidates.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.user_profiles ? displayName(d.user_profiles) : "—"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Avatar className="size-9">
                      <AvatarFallback>{profile ? initials(profile) : "?"}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{profile ? displayName(profile) : "—"}</p>
                      <p className="text-xs text-muted-foreground inline-flex items-center gap-1">
                        <UserIcon className="size-3.5" />
                        Signed in as this driver
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {vehicle.status === "retired" ? (
              <WarningBanner variant="critical" title="This vehicle is retired" description="Retired vehicles can never be assigned." />
            ) : vehicle.status === "out_of_service" ? (
              <WarningBanner
                variant="critical"
                title="This vehicle is out of service"
                description="It cannot be assigned until a mechanic clears it for service."
              />
            ) : vehicle.status !== "available" ? (
              <WarningBanner
                variant="warning"
                title={`Not currently available (${VEHICLE_STATUS_LABELS[vehicle.status]})`}
                description="This vehicle is already connected, in use, or being worked on."
              />
            ) : null}

            {criticalDefects.length > 0 && (
              <WarningBanner
                variant="critical"
                title="Unresolved critical safety defect"
                description={criticalDefects.map((d) => d.description).join(" · ")}
                actions={
                  !canOverride ? (
                    <p className="text-sm">A supervisor or company administrator must override this before the vehicle can be assigned.</p>
                  ) : undefined
                }
              />
            )}

            {criticalDefects.length > 0 && canOverride && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldAlertIcon className="size-4" />
                    Supervisor override
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Label htmlFor="override-reason">Reason it's safe to proceed</Label>
                  <Textarea
                    id="override-reason"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    rows={3}
                    placeholder="Explain why this vehicle can be assigned despite the open critical defect."
                  />
                </CardContent>
              </Card>
            )}

            {connect.isError && !isBlockedByCritical && (
              <WarningBanner variant="critical" title="Couldn't connect" description={connect.error.message} />
            )}

            <div className="flex gap-2">
              <Button
                onClick={() => void handleConnect()}
                disabled={
                  connect.isPending ||
                  vehicle.status === "retired" ||
                  vehicle.status === "out_of_service" ||
                  vehicle.status !== "available" ||
                  (criticalDefects.length > 0 && (!canOverride || overrideReason.trim().length < 10)) ||
                  (canOverride && !selectedDriverId)
                }
              >
                {connect.isPending ? "Connecting…" : criticalDefects.length > 0 && canOverride ? "Override and connect" : "Connect to this vehicle"}
              </Button>
              <Button variant="outline" onClick={reset}>
                Scan a different vehicle
              </Button>
            </div>
          </>
        )}
      </PageContainer>
    );
  }

  return (
    <PageContainer title="Scan Vehicle" description="Scan the QR sticker on the vehicle, or search for it below.">
      <div className="mx-auto w-full max-w-sm space-y-4">
        <QrScanner active={step === "identify"} onDetect={(code) => void handleScanDetect(code)} />

        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Or search by unit, VIN, or plate…"
            className="pl-9"
            aria-label="Search for a vehicle"
          />
        </div>

        {searchQuery.trim() && (
          <div className="space-y-2">
            {searchResults.length === 0 ? (
              <EmptyState icon={QrCodeIcon} title="No matching vehicles" />
            ) : (
              searchResults.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => selectVehicle(v.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left text-sm shadow-sm transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>
                    <span className="font-semibold text-foreground">Unit {v.unit_number}</span>{" "}
                    <span className="text-muted-foreground">{[v.make, v.model].filter(Boolean).join(" ")}</span>
                  </span>
                  <StatusBadge status={v.status} />
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </PageContainer>
  );
}

export { ScanVehiclePage };
