import { CameraIcon, LoaderCircleIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/lib/supabase/client";
import { initials } from "@/lib/format";
import type { UserProfile } from "@/types/database";

interface AvatarUploadProps {
  profile: UserProfile;
  onUploaded: (url: string) => void;
}

/** Uploads to the private `avatars` bucket at {user_id}/{filename} — the
 * exact path convention its storage policy checks (supabase/migrations/
 * 20260101000018_storage.sql). Renders via a signed URL since the bucket
 * isn't public. */
function AvatarUpload({ profile, onUploaded }: AvatarUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [signedUrl, setSignedUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    const avatarUrl = profile.avatar_url;
    let cancelled = false;

    if (!avatarUrl) {
      queueMicrotask(() => {
        if (!cancelled) setSignedUrl(null);
      });
      return () => {
        cancelled = true;
      };
    }

    supabase.storage
      .from("avatars")
      .createSignedUrl(avatarUrl, 60 * 60)
      .then(({ data }) => {
        if (!cancelled && data) setSignedUrl(data.signedUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [profile.avatar_url]);

  async function handleFile(file: File) {
    setIsUploading(true);
    const path = `${profile.id}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (uploadError) {
      toast.error("Couldn't upload photo", { description: uploadError.message });
      setIsUploading(false);
      return;
    }

    const { error: profileError } = await supabase.from("user_profiles").update({ avatar_url: path }).eq("id", profile.id);
    setIsUploading(false);
    if (profileError) {
      toast.error("Photo uploaded but couldn't save to your profile", { description: profileError.message });
      return;
    }
    toast.success("Profile photo updated");
    onUploaded(path);
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <Avatar className="size-16">
          {signedUrl && <AvatarImage src={signedUrl} alt="" />}
          <AvatarFallback className="text-lg">{initials(profile)}</AvatarFallback>
        </Avatar>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          aria-label="Change profile photo"
          className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {isUploading ? <LoaderCircleIcon className="size-3.5 animate-spin" /> : <CameraIcon className="size-3.5" />}
        </button>
      </div>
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

export { AvatarUpload };
