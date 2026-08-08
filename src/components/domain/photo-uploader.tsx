import { CameraIcon, XIcon } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface PhotoUploaderItem {
  id: string;
  previewUrl: string;
  fileName: string;
}

interface PhotoUploaderProps {
  label: string;
  photos: PhotoUploaderItem[];
  onAdd: (files: FileList) => void;
  onRemove: (id: string) => void;
  maxPhotos?: number;
  required?: boolean;
  helperText?: string;
  className?: string;
}

/**
 * Standardized photo capture control for pre-trip / post-trip inspections
 * and damage documentation. `capture="environment"` opens the rear camera
 * directly on mobile. Capture time and location are attached server-side on
 * upload (see architecture plan §12) — this component only handles local
 * selection and preview, never treats the file alone as verified evidence.
 */
function PhotoUploader({
  label,
  photos,
  onAdd,
  onRemove,
  maxPhotos = 6,
  required,
  helperText,
  className,
}: PhotoUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const atLimit = photos.length >= maxPhotos;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-foreground">
          {label}
          {required && <span className="ml-1 text-destructive">*</span>}
        </span>
        <span className="text-xs text-muted-foreground">
          {photos.length}/{maxPhotos}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.map((photo) => (
          <div key={photo.id} className="group relative aspect-square overflow-hidden rounded-md border-2 border-border">
            <img src={photo.previewUrl} alt={photo.fileName} className="size-full object-cover" />
            <button
              type="button"
              onClick={() => onRemove(photo.id)}
              aria-label={`Remove ${photo.fileName}`}
              className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-black/70 text-white focus-visible:outline-2 focus-visible:outline-white"
            >
              <XIcon className="size-4" />
            </button>
          </div>
        ))}

        {!atLimit && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <CameraIcon className="size-6" />
            <span className="text-xs font-medium">Add Photo</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.length) onAdd(event.target.files);
          event.target.value = "";
        }}
      />

      {helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}

      {atLimit && (
        <Button type="button" variant="outline" size="sm" disabled>
          Photo limit reached
        </Button>
      )}
    </div>
  );
}

export { PhotoUploader };
