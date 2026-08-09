import { QrCodeIcon, SearchIcon } from "lucide-react";
import * as React from "react";
import { EmptyState } from "@/components/domain/empty-state";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { Input } from "@/components/ui/input";
import { QrScanner } from "@/features/vehicles/components/qr-scanner";
import { useResolveVehicleByQrCode } from "@/features/vehicles/hooks/use-vehicles";
import { useVehicleSearch } from "@/features/vehicles/hooks/use-vehicles";

/** Scan / search / select — the mechanic-inspection equivalent of the
 * driver QR-connect flow's identify step, reusing the same QrScanner and
 * vehicle-search read APIs (vehicle master data still lives in the
 * existing Postgres `vehicles` table; only new mechanic-inspection data
 * goes through the new backend). */
function VehicleSelectStep({ companyId, onSelect }) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const resolveByCode = useResolveVehicleByQrCode();
  const { data: searchResults = [] } = useVehicleSearch(companyId, searchQuery);

  async function handleScanDetect(code) {
    if (resolveByCode.isPending) return;
    const result = await resolveByCode.mutateAsync(code).catch(() => null);
    if (result) onSelect(result.id);
  }

  return (
    <PageContainer title="Mechanic Readiness Inspection" description="Scan the vehicle's QR sticker, or search for it below.">
      <div className="mx-auto w-full max-w-sm space-y-4">
        <QrScanner active onDetect={(code) => void handleScanDetect(code)} />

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

        {searchQuery.trim() &&
          (searchResults.length === 0 ? (
            <EmptyState icon={QrCodeIcon} title="No matching vehicles" />
          ) : (
            <div className="space-y-2">
              {searchResults.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelect(v.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left text-sm shadow-sm transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span>
                    <span className="font-semibold text-foreground">Unit {v.unit_number}</span>{" "}
                    <span className="text-muted-foreground">{[v.make, v.model].filter(Boolean).join(" ")}</span>
                  </span>
                  <StatusBadge status={v.status} />
                </button>
              ))}
            </div>
          ))}
      </div>
    </PageContainer>
  );
}

export { VehicleSelectStep };
