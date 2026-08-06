import { LoaderCircleIcon, SendIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { PhotoUploader, type PhotoUploaderItem } from "@/components/domain/photo-uploader";
import { PageContainer } from "@/components/layout/page-container";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function BreakdownNewPage() {
  const [description, setDescription] = React.useState("");
  const [photos, setPhotos] = React.useState<PhotoUploaderItem[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit() {
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    setIsSubmitting(false);
    toast.info("Design preview only", {
      description: "Breakdown reporting isn't connected to the office queue yet.",
    });
  }

  return (
    <PageContainer title="Report a Breakdown" description="Unit 214 · This goes straight to the office">
      <WarningBanner
        variant="info"
        title="This goes to the office first"
        description="A dispatcher reviews every breakdown report and assigns a mechanic — you won't dispatch anyone directly."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What's happening?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="breakdown-description">Description</Label>
            <Textarea
              id="breakdown-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Example: Hydraulic leak under the broom arm, vehicle unsafe to continue route."
              rows={4}
            />
          </div>
          <PhotoUploader
            label="Photos"
            photos={photos}
            onAdd={(files) =>
              setPhotos((prev) => [
                ...prev,
                ...Array.from(files).map((f) => ({
                  id: `${f.name}-${f.lastModified}-${Math.random().toString(36).slice(2)}`,
                  previewUrl: URL.createObjectURL(f),
                  fileName: f.name,
                })),
              ].slice(0, 6))
            }
            onRemove={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
            helperText="Your current location is attached automatically when this syncs."
          />
        </CardContent>
      </Card>

      <Button size="lg" className="w-full" disabled={!description.trim() || isSubmitting} onClick={handleSubmit}>
        {isSubmitting ? <LoaderCircleIcon className="animate-spin" /> : <SendIcon />}
        Send to Office
      </Button>
    </PageContainer>
  );
}

export { BreakdownNewPage };
