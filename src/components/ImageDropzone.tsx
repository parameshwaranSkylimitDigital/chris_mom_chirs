import { useCallback, useRef, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { Camera, ImagePlus, RefreshCw, X } from "lucide-react";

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
  const cameraInputRef = useRef<HTMLInputElement>(null);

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
                  cameraInputRef.current?.click();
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
          </div>
        )}
      </div>

      {rejectionError && (
        <p className="badge-red rounded-lg border px-2.5 py-1 text-[11px] font-medium">
          {rejectionError}
        </p>
      )}
    </div>
  );
}
