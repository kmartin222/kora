import jsQR from "jsqr";
import { CameraOffIcon } from "lucide-react";
import * as React from "react";

interface QrScannerProps {
  onDetect: (code: string) => void;
  active: boolean;
}

/** Live camera QR scanner: draws video frames to a hidden canvas and runs
 * jsQR against each one. Falls back to a "camera unavailable" state (rather
 * than a dead screen) if getUserMedia is missing, denied, or there's no
 * camera on the device — the manual-search path in the parent page is what
 * actually keeps the workflow usable when that happens. */
function QrScanner({ onDetect, active }: QrScannerProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const frameRef = React.useRef<number | null>(null);
  const [cameraError, setCameraError] = React.useState<string | null>(null);

  // Always call the latest onDetect without making it an effect dependency
  // — re-subscribing the scan loop on every parent render would tear down
  // and restart the camera stream each time.
  const onDetectRef = React.useRef(onDetect);
  React.useEffect(() => {
    onDetectRef.current = onDetect;
  }, [onDetect]);

  React.useEffect(() => {
    if (!active) return;

    let cancelled = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) setCameraError("This device doesn't support camera access.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        tick();
      } catch {
        if (!cancelled) setCameraError("Couldn't access the camera. Search for the vehicle manually below instead.");
      }
    }

    function tick() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const result = jsQR(imageData.data, imageData.width, imageData.height);
          if (result?.data) {
            onDetectRef.current(result.data);
            return;
          }
        }
      }
      frameRef.current = requestAnimationFrame(tick);
    }

    void start();

    return () => {
      cancelled = true;
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [active]);

  if (cameraError) {
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-secondary/40 p-6 text-center">
        <CameraOffIcon className="size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{cameraError}</p>
      </div>
    );
  }

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-black">
      <video ref={videoRef} muted playsInline className="size-full object-cover" />
      <canvas ref={canvasRef} className="hidden" />
      <div className="pointer-events-none absolute inset-8 rounded-lg border-4 border-white/70" />
    </div>
  );
}

export { QrScanner };
