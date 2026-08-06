import { PrinterIcon, TruckIcon } from "lucide-react";
import QRCode from "qrcode";
import * as React from "react";
import { useParams } from "react-router-dom";
import { ErrorMessage } from "@/components/domain/error-message";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { Button } from "@/components/ui/button";
import { useActiveQrCode, useVehicleDetail } from "@/features/vehicles/hooks/use-vehicles";

/** Standalone printable sticker view — large QR code plus enough
 * identification (fleet number, VIN, plate) that a driver can visually
 * confirm the vehicle before scanning. The app chrome (sidebar/header/
 * bottom nav) hides itself via `print:hidden` (see app-shell.tsx) rather
 * than this page needing its own unauthenticated layout. */
function VehicleQrPrintPage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const { data: vehicle, isLoading, isError, refetch } = useVehicleDetail(vehicleId);
  const { data: qr } = useActiveQrCode(vehicleId);
  const [dataUrl, setDataUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    if (!qr?.code) {
      queueMicrotask(() => {
        if (!cancelled) setDataUrl(null);
      });
      return () => {
        cancelled = true;
      };
    }
    QRCode.toDataURL(qr.code, { width: 480, margin: 2 }).then((url) => {
      if (!cancelled) setDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [qr?.code]);

  if (isLoading) {
    return (
      <div className="p-6">
        <CardListSkeleton />
      </div>
    );
  }

  if (isError || !vehicle) {
    return (
      <div className="p-6">
        <ErrorMessage title="Couldn't load this vehicle" onRetry={() => void refetch()} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
      <div className="flex w-full justify-end print:hidden">
        <Button onClick={() => window.print()}>
          <PrinterIcon />
          Print
        </Button>
      </div>

      <div className="flex flex-col items-center gap-1">
        <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <TruckIcon className="size-5.5" />
        </span>
        <p className="text-3xl font-bold text-foreground">Unit {vehicle.unit_number}</p>
        {(vehicle.year || vehicle.make || vehicle.model) && (
          <p className="text-muted-foreground">{[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ")}</p>
        )}
      </div>

      {dataUrl ? (
        <img src={dataUrl} alt={`QR code for unit ${vehicle.unit_number}`} className="size-[320px]" />
      ) : (
        <div className="flex size-[320px] items-center justify-center border-2 border-dashed border-border text-sm text-muted-foreground">
          No active QR code — generate one from the vehicle's detail page first.
        </div>
      )}

      <div className="space-y-0.5 text-sm text-muted-foreground">
        {vehicle.vin && <p className="font-mono">VIN {vehicle.vin}</p>}
        {vehicle.license_plate && (
          <p>
            Plate {vehicle.license_plate} {vehicle.plate_state}
          </p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Scan to connect for a shift and start a pre-trip inspection.</p>
    </div>
  );
}

export { VehicleQrPrintPage };
