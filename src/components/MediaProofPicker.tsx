import { useEffect, useRef, useState } from "react";
import { Camera, Film, ImagePlus, Play, Video, X } from "lucide-react";
import { getCloudinaryVideoThumbnail } from "../lib/cloudinary";
import { VideoRecorderModal } from "./VideoRecorderModal";

interface TaskMediaDisplayProps {
  proofUrls?: string[];
  proofUrl?: string | null;
  videoUrl?: string | null;
  caption: string;
  onZoom: (url: string, caption: string) => void;
}

export function TaskMediaDisplay({
  proofUrls,
  proofUrl,
  videoUrl,
  caption,
  onZoom,
}: TaskMediaDisplayProps) {
  const [playVideo, setPlayVideo] = useState(false);
  const images =
    proofUrls && proofUrls.length > 0 ? proofUrls : proofUrl ? [proofUrl] : [];

  if (images.length === 0 && !videoUrl) return null;

  return (
    <div className="mt-2 space-y-2">
      {images.length === 1 && (
        <button
          type="button"
          onClick={() => onZoom(images[0]!, caption)}
          className="block w-full overflow-hidden rounded-xl border border-[var(--subcard-border)]"
        >
          <img
            src={images[0]}
            alt={caption}
            className="max-h-56 w-full object-cover"
            loading="lazy"
          />
        </button>
      )}
      {images.length > 1 && (
        <div className="grid grid-cols-2 gap-1.5">
          {images.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => onZoom(url, caption)}
              className="block aspect-square overflow-hidden rounded-xl border border-[var(--subcard-border)]"
            >
              <img
                src={url}
                alt={`${caption} (${idx + 1})`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
      {videoUrl && (
        <div className="overflow-hidden rounded-xl border border-[var(--subcard-border)] bg-black">
          {playVideo ? (
            <video
              src={videoUrl}
              controls
              autoPlay
              playsInline
              preload="none"
              className="max-h-60 w-full object-contain"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlayVideo(true)}
              className="group relative flex w-full items-center justify-center overflow-hidden bg-slate-900/90"
            >
              {(() => {
                const thumb = getCloudinaryVideoThumbnail(videoUrl);
                return thumb ? (
                  <img
                    src={thumb}
                    alt={caption}
                    loading="lazy"
                    className="max-h-52 w-full object-cover opacity-80 transition group-hover:opacity-95"
                  />
                ) : (
                  <div className="h-32 w-full bg-gradient-to-br from-slate-900 via-red-950/40 to-slate-900" />
                );
              })()}
              <span className="absolute inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-xs transition group-hover:scale-105">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-slate-950">
                  <Play className="h-3 w-3 fill-current" />
                </span>
                Play Video
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const MAX_IMAGES = 4;
const MAX_VIDEO_BYTES = 10 * 1024 * 1024; // 10 MB cap

interface MediaProofPickerProps {
  images: File[];
  onImagesChange: (files: File[]) => void;
  video: File | null;
  onVideoChange: (file: File | null) => void;
}

export function MediaProofPicker({
  images,
  onImagesChange,
  video,
  onVideoChange,
}: MediaProofPickerProps) {
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls = images.map((f) => URL.createObjectURL(f));
    setImagePreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [images]);

  useEffect(() => {
    if (!video) {
      setVideoPreview(null);
      return;
    }
    const url = URL.createObjectURL(video);
    setVideoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [video]);

  function addImages(incoming: FileList | File[] | null) {
    if (!incoming) return;
    const valid = Array.from(incoming).filter((f) =>
      f.type.startsWith("image/")
    );
    if (valid.length === 0) return;
    setMediaError(null);
    onImagesChange([...images, ...valid].slice(0, MAX_IMAGES));
  }

  function handleVideoSelect(file: File | null) {
    if (!file) return;
    if (file.size > MAX_VIDEO_BYTES) {
      setMediaError("Video must be under 10 MB");
      return;
    }
    setMediaError(null);
    onVideoChange(file);
  }

  return (
    <div className="space-y-2.5">
      {/* Selected Image Previews */}
      {imagePreviews.length > 0 && (
        <div className="grid grid-cols-4 gap-1.5">
          {imagePreviews.map((url, idx) => (
            <div
              key={url}
              className="relative aspect-square overflow-hidden rounded-lg border border-[var(--subcard-border)]"
            >
              <img
                src={url}
                alt={`Attachment ${idx + 1}`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  onImagesChange(images.filter((_, i) => i !== idx))
                }
                aria-label="Remove photo"
                className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white hover:bg-red-700"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Selected Video Preview */}
      {videoPreview && (
        <div className="relative overflow-hidden rounded-xl border border-[var(--subcard-border)] bg-black">
          <video
            src={videoPreview}
            controls
            playsInline
            className="max-h-44 w-full object-contain"
          />
          <div className="flex items-center justify-between bg-black/75 px-2.5 py-1 text-[10px] text-amber-300">
            <span>🎬 Video ready</span>
            <button
              type="button"
              onClick={() => onVideoChange(null)}
              className="font-semibold text-red-400 hover:underline"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {/* Action Buttons Row */}
      <div className="flex flex-wrap gap-1.5">
        {images.length < MAX_IMAGES && (
          <>
            <label className="theme-pill inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--subcard-border)] px-2.5 text-[11px] font-semibold">
              <Camera className="h-3.5 w-3.5 text-red-400" />
              <span>Take Photo</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  addImages(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <label className="theme-pill inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--subcard-border)] px-2.5 text-[11px] font-semibold">
              <ImagePlus className="h-3.5 w-3.5 text-amber-400" />
              <span>
                Photos ({images.length}/{MAX_IMAGES})
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  addImages(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          </>
        )}

        {!video && (
          <>
            <button
              type="button"
              onClick={() => {
                if (
                  typeof navigator !== "undefined" &&
                  navigator.mediaDevices &&
                  typeof navigator.mediaDevices.getUserMedia === "function"
                ) {
                  setRecorderOpen(true);
                } else {
                  videoInputRef.current?.click();
                }
              }}
              className="theme-pill inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--subcard-border)] px-2.5 text-[11px] font-semibold"
            >
              <Video className="h-3.5 w-3.5 text-emerald-400" />
              Record Video
            </button>
            <label className="theme-pill inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--subcard-border)] px-2.5 text-[11px] font-semibold">
              <Film className="h-3.5 w-3.5 text-sky-400" />
              <span>Pick Video</span>
              <input
                type="file"
                accept="video/*,video/mp4,video/quicktime,video/webm"
                className="sr-only"
                onChange={(e) => {
                  handleVideoSelect(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
            </label>
          </>
        )}
      </div>

      {mediaError && (
        <p className="badge-red rounded-lg border px-2.5 py-1 text-[11px] font-medium">
          {mediaError}
        </p>
      )}

      <input
        ref={videoInputRef}
        type="file"
        accept="video/*,video/mp4,video/quicktime,video/webm"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          handleVideoSelect(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <VideoRecorderModal
        open={recorderOpen}
        onCapture={(f) => handleVideoSelect(f)}
        onClose={() => setRecorderOpen(false)}
        onFallbackInput={() => videoInputRef.current?.click()}
      />
    </div>
  );
}
