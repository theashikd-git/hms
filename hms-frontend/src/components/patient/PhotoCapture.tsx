// File: hms-frontend/src/components/patient/PhotoCapture.tsx
import { useRef, useState } from "react";
import { Camera, X, Aperture } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PhotoCaptureProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}

/** Webcam capture box: Take Photo -> live preview -> Capture -> still image, with X to remove/retake. */
export function PhotoCapture({ value, onChange }: PhotoCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCamera() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStreaming(true);
    } catch {
      setError("Couldn't access the camera - check browser permissions.");
    }
  }

  function stopCamera() {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setStreaming(false);
  }

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(video, 0, 0);
    onChange(canvas.toDataURL("image/jpeg", 0.85));
    stopCamera();
  }

  function remove() {
    onChange(null);
    stopCamera();
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
        {value ? (
          <img src={value} alt="Patient" className="h-full w-full object-cover" />
        ) : streaming ? (
          <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        ) : (
          <Camera className="h-8 w-8 text-slate-300" />
        )}
        {value && (
          <button
            type="button"
            onClick={remove}
            className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-slate-600 shadow hover:bg-white"
            aria-label="Remove photo"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
      {!value && !streaming && (
        <Button type="button" variant="outline" size="sm" onClick={startCamera}>
          Take Photo
        </Button>
      )}
      {streaming && (
        <Button type="button" size="sm" onClick={capture}>
          <Aperture className="h-4 w-4" /> Capture
        </Button>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}