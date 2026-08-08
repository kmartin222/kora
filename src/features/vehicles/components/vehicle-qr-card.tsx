import QRCode from "qrcode";
import * as React from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "@/components/domain/confirm-dialog";
import { ErrorMessage } from "@/components/domain/error-message";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveQrCode, useRegenerateQr } from "@/features/vehicles/hooks/use-vehicles";

interface VehicleQrCardProps {
  vehicleId: string;
  unitNumber: string;
  canManage: boolean;
}

/** QR code generation + printable-view link for one vehicle. Regenerating
 * deactivates the old code (its sticker stops working) — used when a
 * sticker is lost, damaged, or known to be compromised. */
function VehicleQrCard({ vehicleId, unitNumber, canManage }: VehicleQrCardProps) {
  const { data: qr, isLoading, isError, refetch } = useActiveQrCode(vehicleId);
  const regenerate = useRegenerateQr(vehicleId);
  const [dataUrl, setDataUrl] = React.useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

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
    QRCode.toDataURL(qr.code, { width: 220, margin: 1 }).then((url) => {
      if (!cancelled) setDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [qr?.code]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">QR code</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        {isLoading ? (
          <Skeleton className="size-[220px] shrink-0 rounded-md" />
        ) : isError ? (
          <ErrorMessage onRetry={() => void refetch()} />
        ) : !qr || !dataUrl ? (
          <div className="flex size-[220px] shrink-0 items-center justify-center rounded-md border-2 border-dashed border-border text-sm text-muted-foreground">
            No active code
          </div>
        ) : (
          <img src={dataUrl} alt={`QR code for unit ${unitNumber}`} className="size-[220px] shrink-0 rounded-md border border-border" />
        )}

        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Drivers scan this sticker to identify unit {unitNumber} and connect to it for a shift. Print a new one if the
            sticker is lost or damaged — the old code stops working the moment a new one is generated.
          </p>
          {qr && <p className="font-mono text-xs text-muted-foreground">Code: {qr.code}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={!qr} asChild>
              <Link to={`/vehicles/${vehicleId}/qr-print`} target="_blank" rel="noopener noreferrer">
                Printable view
              </Link>
            </Button>
            {canManage && (
              <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)} disabled={regenerate.isPending}>
                {qr ? "Regenerate code" : "Generate code"}
              </Button>
            )}
          </div>
        </div>
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Generate a new QR code?"
        description="The current sticker will stop working immediately. Print and post the new one before removing the old sticker from the vehicle."
        confirmLabel="Generate new code"
        onConfirm={async () => {
          await regenerate.mutateAsync();
        }}
      />
    </Card>
  );
}

export { VehicleQrCard };
