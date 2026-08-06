import { CameraIcon, LoaderCircleIcon, TruckIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase/client";

interface VehiclePhotoUploadProps {
  companyId: string;
  vehicleId: string;
  photoUrl: string | null;
  canEdit: boolean;
  onUploaded: (path: string) => void;
}

/** Uploads to the private `vehicle-media` bucket at {company_id}/{vehicle_id}/{filename}
 * (supabase/migrations/20260101000021_fleet_management.sql) and renders via
 * a signed URL, same pattern as AvatarUpload. */
function VehiclePhotoUpload({ companyId, vehicleId, photoUrl, canEdit, onUploaded }: VehiclePhotoUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [signedUrl, setSignedUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    if (!photoUrl) {
      queueMicrotask(() => {
        if (!cancelled) setSignedUrl(null);
      });
      return () => {
        cancelled = true;
      };
    }

    supabase.storage
      .from("vehicle-media")
      .createSignedUrl(photoUrl, 60 * 60)
      .then(({ data }) => {
        if (!cancelled && data) setSignedUrl(data.signedUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [photoUrl]);

  async function handleFile(file: File) {
    setIsUploading(true);
    const path = `${companyId}/${vehicleId}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage.from("vehicle-media").upload(path, file, { upsert: true });
    if (uploadError) {
      toast.error("Couldn't upload photo", { description: uploadError.message });
      setIsUploading(false);
      return;
    }

    const { error: vehicleError } = await supabase.from("vehicles").update({ photo_url: path }).eq("id", vehicleId);
    setIsUploading(false);
    if (vehicleError) {
      toast.error("Photo uploaded but couldn't save to the vehicle record", { description: vehicleError.message });
      return;
    }
    toast.success("Vehicle photo updated");
    onUploaded(path);
  }

  return (
    <div className="relative size-20 shrink-0">
      <div className="flex size-20 items-center justify-center overflow-hidden rounded-md border border-border bg-secondary text-secondary-foreground">
        {signedUrl ? (
          <img src={signedUrl} alt="" className="size-full object-cover" />
        ) : (
          <TruckIcon className="size-8 text-muted-foreground" />
        )}
      </div>
      {canEdit && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          aria-label="Change vehicle photo"
          className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {isUploading ? <LoaderCircleIcon className="size-3.5 animate-spin" /> : <CameraIcon className="size-3.5" />}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export { VehiclePhotoUpload };
