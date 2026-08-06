import { CameraIcon, CircleIcon, LoaderCircleIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { InspectionProgressBar } from "@/components/domain/inspection-progress-bar";
import { PhotoUploader, type PhotoUploaderItem } from "@/components/domain/photo-uploader";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { CheckResult, InspectionType } from "@/types/domain";

const PRE_TRIP_ITEMS = [
  "Lights, signals & reflectors",
  "Tires, wheels & lug nuts",
  "Service & parking brakes",
  "Steering & mirrors",
  "Engine fluid levels & belts",
  "Sweeper brooms & gutter brooms",
  "Water tank & spray nozzles",
  "Horn & backup alarm",
  "Fire extinguisher & warning triangles",
  "Leaks under the vehicle",
];

const POST_TRIP_ITEMS = [
  "Body & panel damage",
  "Sweeper hopper condition",
  "Brooms & wear pattern",
  "Tires & wheels",
  "Lights & signals",
  "Fluid leaks",
  "Cab interior & seatbelt",
  "Fuel / DEF level",
];

const RESULT_LABEL: Record<CheckResult, string> = { pass: "Pass", fail: "Fail", not_applicable: "N/A" };

interface ItemState {
  label: string;
  result: CheckResult | null;
  notes: string;
}

/**
 * Design-system preview of the driver checklist flow. Local state only — no
 * Supabase writes yet. This exists so the standardized checklist + photo
 * capture UI (required before any future AI damage detection work, per the
 * architecture plan's constraints) can be reviewed before the real
 * `inspections` / `inspection_items` persistence layer is built.
 */
function InspectionChecklistPreview({ type }: { type: InspectionType }) {
  const templateItems = type === "pre_trip" ? PRE_TRIP_ITEMS : POST_TRIP_ITEMS;
  const [items, setItems] = React.useState<ItemState[]>(() =>
    templateItems.map((label) => ({ label, result: null, notes: "" })),
  );
  const [photos, setPhotos] = React.useState<PhotoUploaderItem[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const completed = items.filter((item) => item.result !== null).length;
  const flaggedCount = items.filter((item) => item.result === "fail").length;

  function setResult(index: number, result: CheckResult) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, result } : item)));
  }

  function setNotes(index: number, notes: string) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, notes } : item)));
  }

  function handleAddPhotos(files: FileList) {
    const next = Array.from(files).map((file) => ({
      id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
      previewUrl: URL.createObjectURL(file),
      fileName: file.name,
    }));
    setPhotos((prev) => [...prev, ...next].slice(0, 6));
  }

  function handleRemovePhoto(id: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  async function handleSubmit() {
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    setIsSubmitting(false);
    toast.info("Design preview only", {
      description: "This checklist isn't connected to a backend yet — nothing was saved.",
    });
  }

  return (
    <div className="space-y-4">
      <InspectionProgressBar completed={completed} total={items.length} flaggedCount={flaggedCount} />

      {flaggedCount > 0 && (
        <WarningBanner
          variant="warning"
          title={`${flaggedCount} item${flaggedCount === 1 ? "" : "s"} flagged`}
          description="Flagged items should include a note and a photo — supervisors are notified once this inspection is submitted."
        />
      )}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {items.map((item, index) => (
            <div key={item.label} className="space-y-3 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <CircleIcon
                    className={cn(
                      "size-2.5 shrink-0",
                      item.result === "pass" && "fill-success text-success",
                      item.result === "fail" && "fill-destructive text-destructive",
                      item.result === "not_applicable" && "fill-muted-foreground text-muted-foreground",
                      item.result === null && "fill-border text-border",
                    )}
                  />
                  <span className="text-sm font-medium text-foreground">{item.label}</span>
                </div>
                <div className="flex gap-1.5" role="group" aria-label={`${item.label} result`}>
                  {(["pass", "fail", "not_applicable"] as const).map((result) => (
                    <Button
                      key={result}
                      type="button"
                      size="sm"
                      variant={item.result === result ? (result === "fail" ? "destructive" : "default") : "outline"}
                      onClick={() => setResult(index, result)}
                      aria-pressed={item.result === result}
                    >
                      {RESULT_LABEL[result]}
                    </Button>
                  ))}
                </div>
              </div>
              {item.result === "fail" && (
                <div className="space-y-1.5 pl-4.5">
                  <Label htmlFor={`notes-${index}`}>What's wrong?</Label>
                  <Textarea
                    id={`notes-${index}`}
                    value={item.notes}
                    onChange={(e) => setNotes(index, e.target.value)}
                    placeholder="Describe the issue for the mechanic…"
                    rows={2}
                  />
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Vehicle condition photos</CardTitle>
        </CardHeader>
        <CardContent>
          <PhotoUploader
            label="Photos"
            photos={photos}
            onAdd={handleAddPhotos}
            onRemove={handleRemovePhoto}
            helperText="Capture time and location are recorded automatically when this syncs — a supervisor can always review the original photo, not just the AI or GPS summary of it."
          />
        </CardContent>
      </Card>

      <Button className="w-full" size="lg" onClick={handleSubmit} disabled={completed < items.length || isSubmitting}>
        {isSubmitting ? <LoaderCircleIcon className="animate-spin" /> : <CameraIcon />}
        Submit {type === "pre_trip" ? "Pre-Trip" : "Post-Trip"} Inspection
      </Button>
    </div>
  );
}

export { InspectionChecklistPreview };
