import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDropzone, type FileRejection } from "react-dropzone";
import { Camera, ImagePlus, RefreshCw, SwitchCamera, X } from "lucide-react";

interface ImageDropzoneProps {
  file: File | null;
  previewUrl: string | null;
  onChange: (file: File | null) => void;
  label?: string;
  compact?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImageDropzone({
  file,
  previewUrl,
  onChange,
  label = "Tap or drop a photo",
  compact = false,
}: ImageDropzoneProps) {
  const [rejectionError, setRejectionError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!cameraOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    async function startStream() {
      stopCameraStream();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        // Camera API unavailable or denied -> fall back to native capture input
        if (!cancelled) {
          setCameraOpen(false);
          cameraInputRef.current?.click();
        }
      }
    }

    void startStream();
    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraOpen, facingMode, stopCameraStream]);

  function handleOpenCamera() {
    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function"
    ) {
      setCameraOpen(true);
    } else {
      cameraInputRef.current?.click();
    }
  }

  function handleSnapPhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `camera-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        setRejectionError(null);
        onChange(captured);
        setCameraOpen(false);
      },
      "image/jpeg",
      0.9
    );
  }

  const onDrop = useCallback(
    (accepted: File[], rejected: FileRejection[]) => {
      if (rejected.length > 0) {
        const firstErr = rejected[0]?.errors[0];
        setRejectionError(
          firstErr?.code === "file-too-large"
            ? "Image must be under 15 MB"
            : "Please choose an image file"
        );
        return;
      }
      setRejectionError(null);
      if (accepted[0]) {
        onChange(accepted[0]);
      }
    },
    [onChange]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    maxFiles: 1,
    maxSize: 15 * 1024 * 1024,
    multiple: false,
    noClick: Boolean(previewUrl),
    useFsAccessApi: false,
  });

  return (
    <div className="space-y-1.5">
      <div
        {...getRootProps()}
        className={`relative overflow-hidden rounded-xl border-2 border-dashed transition ${
          isDragActive
            ? "scale-[1.01] border-amber-400 bg-amber-500/10"
            : previewUrl
              ? "border-[var(--subcard-border)] border-solid"
              : "theme-input cursor-pointer hover:border-amber-400/70"
        }`}
      >
        <input {...getInputProps()} />

        {previewUrl ? (
          <div className="relative bg-black/30">
            <img
              src={previewUrl}
              alt="Selected photo preview"
              className={`w-full object-cover ${compact ? "h-32" : "h-44"}`}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2.5 pb-2 pt-6">
              <span className="truncate text-[11px] font-medium text-white/90">
                {file ? formatBytes(file.size) : "Ready"}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  open();
                }}
                className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition hover:bg-black/80"
              >
                <RefreshCw className="h-3 w-3" />
                Change
              </button>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRejectionError(null);
                onChange(null);
              }}
              aria-label="Remove photo"
              className="absolute right-2 top-2 rounded-full bg-black/65 p-1.5 text-white backdrop-blur-xs transition hover:bg-red-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div
            className={`flex flex-col items-center justify-center gap-1.5 text-center ${
              compact ? "px-3 py-4" : "px-4 py-6"
            }`}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/15 text-red-400">
              <ImagePlus className="h-4 w-4" />
            </div>
            <p className="text-theme-primary text-xs font-semibold">
              {isDragActive ? "Drop photo here!" : label}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenCamera();
                }}
                className="theme-pill inline-flex items-center gap-1 rounded-full border border-[var(--subcard-border)] px-2.5 py-1 text-[11px] font-semibold"
              >
                <Camera className="h-3 w-3 text-red-400" />
                Take Photo
              </button>
              <span className="text-theme-muted text-[10px]">
                or pick from gallery
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Native fallback camera input kept outside dropzone root */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) {
            setRejectionError(null);
            onChange(picked);
          }
          e.target.value = "";
        }}
      />

      {rejectionError && (
        <p className="badge-red rounded-lg border px-2.5 py-1 text-[11px] font-medium">
          {rejectionError}
        </p>
      )}

      {cameraOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[60] flex flex-col bg-black"
          >
            <div className="flex items-center justify-between px-4 py-3 text-white">
              <span className="text-sm font-semibold">📸 Take Photo</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((m) =>
                      m === "environment" ? "user" : "environment"
                    )
                  }
                  aria-label="Switch camera"
                  className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
                >
                  <SwitchCamera className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCameraOpen(false)}
                  aria-label="Close camera"
                  className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex items-center justify-center bg-black/80 py-6">
              <button
                type="button"
                onClick={handleSnapPhoto}
                aria-label="Capture photo"
                className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20 transition active:scale-90"
              >
                <span className="h-12 w-12 rounded-full bg-white" />
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
