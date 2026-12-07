import { X } from "lucide-react";

interface ImageLightboxProps {
  imageUrl: string | null;
  caption?: string;
  onClose: () => void;
}

export function ImageLightbox({
  imageUrl,
  caption,
  onClose,
}: ImageLightboxProps) {
  if (!imageUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-3xl border border-amber-400/30 bg-slate-900 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image preview"
          className="absolute right-3 top-3 rounded-full bg-slate-950/75 p-2 text-white hover:bg-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
        <img
          src={imageUrl}
          alt={caption ?? "Preview"}
          className="max-h-[80vh] w-full object-contain"
        />
        {caption && (
          <p className="border-t border-slate-800 px-4 py-3 text-xs text-slate-200">
            {caption}
          </p>
        )}
      </div>
    </div>
  );
}
