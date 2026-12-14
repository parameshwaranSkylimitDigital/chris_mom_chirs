import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, usePaginatedQuery } from "convex/react";
import { Film, Pause, Play, Plus, Upload, Video, X } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { uploadCompressedImage } from "../lib/imageCompression";
import { formatErrorMessage } from "../lib/errors";
import { formatRelativeTime } from "../lib/dates";
import { ReactionBar } from "./ReactionBar";
import { ImageDropzone } from "./ImageDropzone";
import { VideoRecorderModal } from "./VideoRecorderModal";

interface MomentsTabProps {
  sessionToken: string;
  locations: string[];
  bento?: boolean;
}

export function MomentsTab({
  sessionToken,
  locations,
  bento = false,
}: MomentsTabProps) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.moments.listMoments,
    { sessionToken },
    { initialNumItems: 8 }
  );
  const generateUploadUrl = useMutation(api.tasks.generateUploadUrl);
  const createMoment = useMutation(api.moments.createMoment);
  const reactToMoment = useMutation(api.moments.reactToMoment);

  const [composerOpen, setComposerOpen] = useState(false);
  const [autoScroll, setAutoScroll] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [isHovering, setIsHovering] = useState(false);
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const videoFallbackRef = useRef<HTMLInputElement>(null);
  const [locationFilter, setLocationFilter] = useState<number | "all">("all");
  const [selectedMomentId, setSelectedMomentId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!videoFile) {
      setVideoPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(videoFile);
    setVideoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  // Auto-fetch next page when sentinel scrolls into view
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || status !== "CanLoadMore") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore(8);
        }
      },
      {
        root: bento ? scrollContainerRef.current : null,
        rootMargin: "120px",
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [status, loadMore, bento, results.length]);

  // Smooth slow timeline auto-scroll in Bento mode (pauses on hover/modal/composer)
  useEffect(() => {
    if (!bento || !autoScroll || isHovering || composerOpen || selectedMomentId) {
      return;
    }
    const el = scrollContainerRef.current;
    if (!el) return;

    let rafId = 0;
    let lastTime = performance.now();
    let carry = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (el.scrollHeight > el.clientHeight) {
        carry += dt * 24; // ~24px/sec smooth timeline drift
        if (carry >= 1) {
          const step = Math.floor(carry);
          carry -= step;
          if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
            if (status === "Exhausted") {
              el.scrollTop = 0;
            }
          } else {
            el.scrollTop += step;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [bento, autoScroll, isHovering, composerOpen, selectedMomentId, status]);

  async function handlePost(e: FormEvent) {
    e.preventDefault();
    if (!file && !videoFile) {
      setError("Please select a photo or video to share");
      return;
    }
    setError(null);
    setToast(null);
    setBusy(true);
    try {
      if (videoFile) {
        if (videoFile.size > 25 * 1024 * 1024) {
          throw new Error("Video must be under 25 MB");
        }
        const uploadUrl = await generateUploadUrl({ sessionToken });
        const res = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": videoFile.type || "video/webm" },
          body: videoFile,
        });
        if (!res.ok) throw new Error("Video upload failed");
        const { storageId } = (await res.json()) as {
          storageId: Parameters<typeof createMoment>[0]["videoStorageId"];
        };
        await createMoment({ sessionToken, videoStorageId: storageId, caption });
      } else if (file) {
        const storageId = await uploadCompressedImage(file, () =>
          generateUploadUrl({ sessionToken })
        );
        await createMoment({ sessionToken, storageId, caption });
      }
      setCaption("");
      setFile(null);
      setVideoFile(null);
      setComposerOpen(false);
      setToast("Posted to all offices! 🎄");
    } catch (err) {
      setError(formatErrorMessage(err, "Upload failed"));
    } finally {
      setBusy(false);
    }
  }

  const filteredMoments = results.filter((m) =>
    bento
      ? locationFilter === "all" || m.authorLocationIndex === locationFilter
      : true
  );

  const selectedMoment = selectedMomentId
    ? results.find((m) => m._id === selectedMomentId) ?? null
    : null;

  return (
    <div
      className={
        bento
          ? "flex min-h-0 flex-1 flex-col gap-3 overflow-hidden"
          : "space-y-4"
      }
    >
      {bento && (
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <select
              value={locationFilter === "all" ? "all" : String(locationFilter)}
              onChange={(e) => {
                const val = e.target.value;
                setLocationFilter(val === "all" ? "all" : Number(val));
              }}
              aria-label="Filter moments by office"
              className="theme-input h-8 rounded-full border px-3 text-xs font-medium outline-none sm:h-9"
            >
              <option value="all">All Offices ({locations.length})</option>
              {locations.map((loc, idx) => (
                <option key={loc} value={idx}>
                  {loc}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setAutoScroll((v) => !v)}
              title={
                autoScroll ? "Pause timeline scroll" : "Resume timeline scroll"
              }
              className="theme-pill inline-flex h-8 items-center gap-1 rounded-full border border-[var(--subcard-border)] px-2.5 text-xs font-medium sm:h-9"
            >
              {autoScroll ? (
                <>
                  <Pause className="h-3 w-3" /> Auto
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" /> Paused
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-red-700 px-3 text-xs font-semibold text-white shadow hover:bg-red-800 sm:h-9 sm:px-3.5"
          >
            {composerOpen ? (
              <>
                <X className="h-3.5 w-3.5" /> Close
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> Share
              </>
            )}
          </button>
        </div>
      )}

      {toast && (
        <p className="badge-emerald shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium">
          {toast}
        </p>
      )}

      {composerOpen && bento && (
        <form
          onSubmit={handlePost}
          className="festive-card shrink-0 space-y-2.5 rounded-2xl border p-3.5 shadow-sm"
        >
          {videoPreviewUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-[var(--subcard-border)] bg-black">
              <video
                src={videoPreviewUrl}
                controls
                playsInline
                className="max-h-40 w-full object-contain"
              />
              <div className="flex items-center justify-between bg-black/75 px-2.5 py-1 text-[10px] text-amber-300">
                <span>⏳ Video auto-deletes after 24h</span>
                <button
                  type="button"
                  onClick={() => setVideoFile(null)}
                  className="font-semibold text-red-400 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <ImageDropzone
                file={file}
                previewUrl={previewUrl}
                onChange={(f) => {
                  setFile(f);
                  if (f) setVideoFile(null);
                }}
                label="Tap or drop a festive photo"
                compact
              />
              {!file && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRecorderOpen(true)}
                    className="theme-pill inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--subcard-border)] py-1.5 text-[11px] font-semibold"
                  >
                    <Video className="h-3.5 w-3.5 text-emerald-400" />
                    Record 24h Video
                  </button>
                  <label className="theme-pill inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--subcard-border)] py-1.5 text-[11px] font-semibold">
                    <Film className="h-3.5 w-3.5 text-sky-400" />
                    <span>Pick Video</span>
                    <input
                      type="file"
                      accept="video/*,video/mp4,video/quicktime,video/webm"
                      className="sr-only"
                      onChange={(e) => {
                        const picked = e.target.files?.[0];
                        if (picked) {
                          if (picked.size > 25 * 1024 * 1024) {
                            setError("Video must be under 25 MB");
                          } else {
                            setError(null);
                            setFile(null);
                            setVideoFile(picked);
                          }
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <input
                type="text"
                required
                maxLength={200}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a festive caption..."
                className="theme-input h-9 w-full rounded-xl border pl-3 pr-12 text-xs sm:text-sm"
              />
              <span className="text-theme-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px]">
                {caption.length}/200
              </span>
            </div>
            <button
              type="submit"
              disabled={busy || (!file && !videoFile)}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {busy ? "Posting..." : "Post"}
            </button>
          </div>
          {error && (
            <p className="badge-red rounded-xl border px-3 py-1.5 text-xs font-medium">
              {error}
            </p>
          )}
        </form>
      )}

      {status === "LoadingFirstPage" ? (
        <p className="text-theme-muted py-6 text-center text-sm">
          Loading moments...
        </p>
      ) : filteredMoments.length === 0 ? (
        <div className="festive-card rounded-3xl border p-8 text-center text-sm">
          <p className="text-theme-muted">
            No Christmas moments posted yet—share the first holiday photo! 🎄
          </p>
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
          onTouchStart={() => setIsHovering(true)}
          onTouchEnd={() => setIsHovering(false)}
          className={
            bento
              ? "thin-scroll grid min-h-0 flex-1 auto-rows-max grid-cols-2 content-start gap-1.5 overflow-y-auto pr-1"
              : "grid grid-cols-2 gap-1"
          }
        >
          {filteredMoments.map((m, idx) => {
            const isFeatured = idx % 5 === 0;
            const reactionPairs: Array<[string, number]> = [
              ["🎄", m.reactions.tree],
              ["🎅", m.reactions.santa],
              ["🎁", m.reactions.gift],
              ["😂", m.reactions.laugh],
              ["❤️", m.reactions.heart],
              ["🔥", m.reactions.fire ?? 0],
            ];
            const activeEmojis = reactionPairs
              .filter(([, count]) => count > 0)
              .sort((a, b) => b[1] - a[1])
              .map(([emoji]) => emoji)
              .join("");
            const totalReactions =
              m.reactions.tree +
              m.reactions.santa +
              m.reactions.gift +
              m.reactions.laugh +
              m.reactions.heart +
              (m.reactions.fire ?? 0);

            return (
              <button
                key={m._id}
                type="button"
                onClick={() => setSelectedMomentId(m._id)}
                className={`group relative overflow-hidden rounded-lg border border-[var(--subcard-border)] bg-black/20 text-left transition hover:border-amber-400/60 focus:outline-none ${
                  isFeatured ? "col-span-2 aspect-video" : "aspect-square"
                }`}
              >
                {m.mediaType === "video" && m.videoUrl ? (
                  <>
                    <video
                      src={m.videoUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                    <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-xs">
                      <Play className="h-2.5 w-2.5 fill-current" /> 24h
                    </span>
                  </>
                ) : (
                  m.imageUrl && (
                    <img
                      src={m.imageUrl}
                      alt={m.caption}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  )
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/75 via-black/25 to-transparent px-2.5 pb-2 pt-6">
                  <span className="truncate text-[11px] font-semibold text-white">
                    {m.authorName}
                  </span>
                  {totalReactions > 0 && (
                    <span className="shrink-0 rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                      {activeEmojis} {totalReactions}
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          {/* Auto-fetch infinite scroll sentinel */}
          <div
            ref={sentinelRef}
            className="col-span-2 py-2 text-center"
          >
            {status === "LoadingMore" && (
              <span className="text-theme-muted text-xs">
                Loading more moments... 🎄
              </span>
            )}
          </div>
        </div>
      )}

      {/* Mobile Floating Action Button (bottom-right, thumb-friendly) */}
      {!bento && (
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          aria-label="Share a Moment"
          className="fixed bottom-20 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-red-700 text-white shadow-lg shadow-red-950/40 transition active:scale-95 hover:bg-red-800"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}

      {/* Mobile Composer Modal */}
      {composerOpen && !bento && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setComposerOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:items-center"
        >
          <form
            onSubmit={handlePost}
            onClick={(e) => e.stopPropagation()}
            className="festive-card w-full max-w-md space-y-3 rounded-2xl border p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-theme-primary text-xs font-bold">
                📸 Share a Moment
              </span>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close composer"
                className="text-theme-muted rounded-full p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {videoPreviewUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-[var(--subcard-border)] bg-black">
                <video
                  src={videoPreviewUrl}
                  controls
                  playsInline
                  className="max-h-48 w-full object-contain"
                />
                <div className="flex items-center justify-between bg-black/75 px-2.5 py-1 text-[10px] text-amber-300">
                  <span>⏳ Video auto-deletes after 24h</span>
                  <button
                    type="button"
                    onClick={() => setVideoFile(null)}
                    className="font-semibold text-red-400 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <ImageDropzone
                  file={file}
                  previewUrl={previewUrl}
                  onChange={(f) => {
                    setFile(f);
                    if (f) setVideoFile(null);
                  }}
                  label="Tap to take or choose a photo"
                />
                {!file && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRecorderOpen(true)}
                      className="theme-pill inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--subcard-border)] py-2 text-xs font-semibold"
                    >
                      <Video className="h-3.5 w-3.5 text-emerald-400" />
                      Record Video
                    </button>
                    <label className="theme-pill inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--subcard-border)] py-2 text-xs font-semibold">
                      <Film className="h-3.5 w-3.5 text-sky-400" />
                      <span>Pick Video</span>
                      <input
                        type="file"
                        accept="video/*,video/mp4,video/quicktime,video/webm"
                        className="sr-only"
                        onChange={(e) => {
                          const picked = e.target.files?.[0];
                          if (picked) {
                            if (picked.size > 25 * 1024 * 1024) {
                              setError("Video must be under 25 MB");
                            } else {
                              setError(null);
                              setFile(null);
                              setVideoFile(picked);
                            }
                          }
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            <div className="relative">
              <input
                type="text"
                required
                maxLength={200}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a festive caption..."
                className="theme-input h-9 w-full rounded-xl border pl-3 pr-12 text-xs"
              />
              <span className="text-theme-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px]">
                {caption.length}/200
              </span>
            </div>

            <button
              type="submit"
              disabled={busy || (!file && !videoFile)}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {busy ? "Posting..." : "Post Moment"}
            </button>

            {error && (
              <p className="badge-red rounded-xl border px-3 py-1.5 text-xs font-medium">
                {error}
              </p>
            )}
          </form>
        </div>
      )}

      {/* Moment Detail Modal */}
      {selectedMoment && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedMomentId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="festive-card w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--subcard-border)] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="festive-subcard text-theme-secondary flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold">
                  {selectedMoment.authorName.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-theme-primary truncate text-xs font-semibold">
                    {selectedMoment.authorName}
                  </p>
                  <p className="text-theme-muted truncate text-[10px]">
                    {locations[selectedMoment.authorLocationIndex] ??
                      `Office ${selectedMoment.authorLocationIndex + 1}`}{" "}
                    · {formatRelativeTime(selectedMoment.createdAt)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMomentId(null)}
                aria-label="Close moment details"
                className="text-theme-muted rounded-full p-1.5 transition hover:opacity-80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedMoment.mediaType === "video" && selectedMoment.videoUrl ? (
              <div className="bg-black">
                <video
                  src={selectedMoment.videoUrl}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[60vh] w-full object-contain"
                />
                <div className="bg-black/80 px-3.5 py-1 text-[10px] text-amber-300">
                  ⏳ Video auto-deletes after 24h to save storage
                </div>
              </div>
            ) : (
              selectedMoment.imageUrl && (
                <div className="bg-black/40">
                  <img
                    src={selectedMoment.imageUrl}
                    alt={selectedMoment.caption}
                    className="max-h-[60vh] w-full object-contain"
                  />
                </div>
              )
            )}

            <div className="space-y-2 px-3.5 py-3">
              <ReactionBar
                reactions={selectedMoment.reactions}
                myReactions={selectedMoment.myReactions}
                compact
                onReact={(reaction) =>
                  void reactToMoment({
                    sessionToken,
                    momentId: selectedMoment._id,
                    reaction,
                  })
                }
              />
              <p className="text-theme-primary text-xs leading-relaxed sm:text-sm">
                <strong className="mr-1.5 font-semibold">
                  {selectedMoment.authorName}
                </strong>
                <span className="text-theme-secondary">
                  {selectedMoment.caption}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}
      <input
        ref={videoFallbackRef}
        type="file"
        accept="video/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) {
            setFile(null);
            setVideoFile(picked);
          }
          e.target.value = "";
        }}
      />

      <VideoRecorderModal
        open={recorderOpen}
        onCapture={(f) => {
          setFile(null);
          setVideoFile(f);
        }}
        onClose={() => setRecorderOpen(false)}
        onFallbackInput={() => videoFallbackRef.current?.click()}
      />
    </div>
  );
}
