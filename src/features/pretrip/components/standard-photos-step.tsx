import { CameraIcon, CheckIcon, LoaderCircleIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { STANDARD_PHOTO_SLOTS, type PhotoSlotKey } from "@/features/pretrip/constants";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import { cn } from "@/lib/utils";
import type { InspectionMedia } from "@/types/database";

interface StandardPhotosStepProps {
  media: InspectionMedia[];
  onUpload: (file: File, slot: PhotoSlotKey) => Promise<void>;
  onBack: () => void;
  onContinue: () => void;
}

/** The ten standardized walk-around photos — independent of any single
 * checklist item, so they're modeled and captured as their own step rather
 * than attached to a response. Each slot accepts a re-take (uploads
 * replace, they don't stack). */
function StandardPhotosStep({ media, onUpload, onBack, onContinue }: StandardPhotosStepProps) {
  const [uploadingSlot, setUploadingSlot] = React.useState<PhotoSlotKey | null>(null);
  const inputRefs = React.useRef<Record<string, HTMLInputElement | null>>({});

  const capturedSlots = new Set(media.filter((m) => m.photo_slot).map((m) => m.photo_slot));
  const allCaptured = STANDARD_PHOTO_SLOTS.every((s) => capturedSlots.has(s.key));

  async function handleFile(slot: PhotoSlotKey, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingSlot(slot);
    try {
      await onUpload(file, slot);
    } catch (err) {
      toast.error(`Couldn't upload the ${STANDARD_PHOTO_SLOTS.find((s) => s.key === slot)?.label} photo`, {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setUploadingSlot(null);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="grid grid-cols-2 gap-3 pt-6 sm:grid-cols-3">
          {STANDARD_PHOTO_SLOTS.map((slot) => {
            const captured = capturedSlots.has(slot.key);
            const isUploading = uploadingSlot === slot.key;
            return (
              <button
                key={slot.key}
                type="button"
                onClick={() => inputRefs.current[slot.key]?.click()}
                disabled={isUploading}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center gap-1.5 rounded-md border-2 p-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  captured ? "border-success bg-success/10 text-success-foreground" : "border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary",
                )}
              >
                {isUploading ? (
                  <LoaderCircleIcon className="size-6 animate-spin" />
                ) : captured ? (
                  <CheckIcon className="size-6 text-success" />
                ) : (
                  <CameraIcon className="size-6" />
                )}
                <span className="text-xs font-medium">{slot.label}</span>
                <input
                  ref={(el) => {
                    inputRefs.current[slot.key] = el;
                  }}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => void handleFile(slot.key, e)}
                />
              </button>
            );
          })}
        </CardContent>
      </Card>
      <p className="text-center text-xs text-muted-foreground">
        {capturedSlots.size} of {STANDARD_PHOTO_SLOTS.length} required photos captured
      </p>

      <WizardFooter onBack={onBack} onContinue={onContinue} continueDisabled={!allCaptured} />
    </div>
  );
}

export { StandardPhotosStep };
