import { CameraIcon, CheckCircle2Icon, ClockIcon, GaugeIcon, MapPinIcon, TriangleAlertIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { ChecklistSection } from "@/features/pretrip/lib/utils";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import type { InspectionResponse, InspectionTemplateItem, Inspection } from "@/types/database";
import { isItemAnswered, isResponseFailing, findResponse } from "@/features/pretrip/lib/utils";
import { STANDARD_PHOTO_SLOTS } from "@/features/pretrip/constants";

interface ReviewStepProps {
  vehicle: { unit_number: string };
  inspection: Inspection;
  sections: ChecklistSection[];
  responses: InspectionResponse[];
  photoSlotCount: number;
  itemPhotoCount: number;
  gps: { lat: number; lng: number } | null;
  startedAt: string;
  onBack: () => void;
  onContinue: () => void;
}

function ReviewStep({ vehicle, inspection, sections, responses, photoSlotCount, itemPhotoCount, gps, startedAt, onBack, onContinue }: ReviewStepProps) {
  const allItems: InspectionTemplateItem[] = sections.flatMap((s) => s.items);
  const failedCount = allItems.filter((i) => isResponseFailing(i, findResponse(responses, i.id))).length;
  const totalAnswered = allItems.filter((i) => isItemAnswered(i, responses)).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Unit {vehicle.unit_number}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm">
          <div className="inline-flex items-center gap-1.5 text-muted-foreground">
            <GaugeIcon className="size-3.5" />
            {inspection.odometer ?? "—"} mi
          </div>
          <div className="inline-flex items-center gap-1.5 text-muted-foreground">
            <ClockIcon className="size-3.5" />
            {inspection.engine_hours ?? "—"} hrs
          </div>
          <div className="inline-flex items-center gap-1.5 text-muted-foreground">
            <MapPinIcon className="size-3.5" />
            {gps ? `${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}` : "No GPS captured"}
          </div>
          <div className="inline-flex items-center gap-1.5 text-muted-foreground">
            <ClockIcon className="size-3.5" />
            Started {new Date(startedAt).toLocaleTimeString()}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Checklist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <CheckCircle2Icon className="size-4 text-success" />
              Items answered
            </span>
            <span className="font-medium">
              {totalAnswered} / {allItems.length}
            </span>
          </div>
          {failedCount > 0 && (
            <div className="flex items-center justify-between text-warning-foreground">
              <span className="inline-flex items-center gap-1.5">
                <TriangleAlertIcon className="size-4" />
                Items flagged
              </span>
              <span className="font-medium">{failedCount}</span>
            </div>
          )}
          <Separator />
          {sections.map((section) => {
            const answered = section.items.filter((i) => isItemAnswered(i, responses)).length;
            return (
              <div key={section.section} className="flex items-center justify-between text-muted-foreground">
                <span>{section.section}</span>
                <span>
                  {answered} / {section.items.length}
                </span>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Photos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <CameraIcon className="size-4" />
              Standardized photos
            </span>
            <span className="font-medium">
              {photoSlotCount} / {STANDARD_PHOTO_SLOTS.length}
            </span>
          </div>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Item photos attached</span>
            <span>{itemPhotoCount}</span>
          </div>
        </CardContent>
      </Card>

      <WizardFooter onBack={onBack} onContinue={onContinue} continueLabel="Continue to attestation" />
    </div>
  );
}

export { ReviewStep };
