import { Suspense, lazy, useEffect, useState } from "react";
import { useMutation } from "convex/react";
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  SkipForward,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { uploadCompressedImage } from "../lib/imageCompression";
import { formatFriendlyDay } from "../lib/dates";
import { formatErrorMessage } from "../lib/errors";
import {
  ReactionBar,
  type ReactionKey,
  type ReactionsCount,
} from "./ReactionBar";
import { ImageLightbox } from "./ImageLightbox";
import { ImageDropzone } from "./ImageDropzone";

const ChristmasScene3D = lazy(() =>
  import("./ChristmasScene3D").then((m) => ({
    default: m.ChristmasScene3D,
  }))
);

export interface IncomingTaskItem {
  _id: Id<"tasks">;
  taskType: "mom" | "anonymous";
  dayKey: string;
  title: string;
  status: "pending" | "in_review" | "done" | "skipped";
  proofUrl: string | null;
  proofNote: string | null;
  reviewNote: string | null;
  reactions: ReactionsCount;
  myReactions: ReactionKey[];
  createdAt: number;
}

interface IncomingTasksTabProps {
  sessionToken: string;
  tasks: IncomingTaskItem[];
}

export function IncomingTasksTab({
  sessionToken,
  tasks,
}: IncomingTasksTabProps) {
  const generateUploadUrl = useMutation(api.tasks.generateUploadUrl);
  const completeTask = useMutation(api.tasks.completeTask);
  const skipElfTask = useMutation(api.tasks.skipElfTask);
  const reactToTask = useMutation(api.tasks.reactToTask);

  const [activeTaskId, setActiveTaskId] = useState<Id<"tasks"> | null>(null);
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);
  const [lightbox, setLightbox] = useState<{
    url: string;
    caption: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function handleComplete(taskId: Id<"tasks">) {
    setError(null);
    setBusy(true);
    try {
      let proofStorageId: Id<"_storage"> | undefined;
      if (file) {
        proofStorageId = await uploadCompressedImage(file, () =>
          generateUploadUrl({ sessionToken })
        );
      }
      await completeTask({
        sessionToken,
        taskId,
        proofStorageId,
        proofNote: note || undefined,
      });
      setActiveTaskId(null);
      setNote("");
      setFile(null);
    } catch (err) {
      setError(formatErrorMessage(err, "Could not submit task"));
    } finally {
      setBusy(false);
    }
  }

  async function handleSkip(taskId: Id<"tasks">) {
    setError(null);
    setBusy(true);
    try {
      await skipElfTask({ sessionToken, taskId });
    } catch (err) {
      setError(formatErrorMessage(err, "Could not skip task"));
    } finally {
      setBusy(false);
    }
  }

  const activeTasks = tasks.filter(
    (t) => t.status === "pending" || t.status === "in_review"
  );
  const closedTasks = tasks.filter(
    (t) => t.status === "done" || t.status === "skipped"
  );

  return (
    <div className="min-w-0 space-y-3">
      {error && (
        <p className="badge-red rounded-xl border px-3 py-1.5 text-xs font-medium">
          {error}
        </p>
      )}

      {/* Pending & In Review Tasks */}
      {activeTasks.length === 0 ? (
        <div className="festive-card rounded-2xl border p-5 text-center">
          <Suspense fallback={<div className="mb-1 text-2xl">☃️</div>}>
            <ChristmasScene3D variant="snowman" heightClass="h-32" />
          </Suspense>
          <p className="text-theme-primary text-sm font-semibold">
            You&apos;re all caught up! 🎉
          </p>
          <p className="text-theme-muted mt-1 text-xs">
            Check out the Daily Board or send an Elf Task from My Child.
          </p>
        </div>
      ) : (
        <div className="festive-card divide-y divide-[var(--subcard-border)] overflow-hidden rounded-2xl border">
          {activeTasks.map((t) => (
            <div key={t._id} className="px-3.5 py-3 sm:px-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5 text-[11px]">
                  <span
                    className="font-semibold"
                    style={{
                      color:
                        t.taskType === "mom"
                          ? "var(--badge-red-text)"
                          : "var(--badge-emerald-text)",
                    }}
                  >
                    {t.taskType === "mom" ? "🎅 Secret Mom" : "🧝 Secret Elf"}
                  </span>
                  <span className="text-theme-muted">
                    · {formatFriendlyDay(t.dayKey)}
                  </span>
                </div>
                {t.status === "in_review" && (
                  <span
                    className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium"
                    style={{ color: "var(--badge-amber-text)" }}
                  >
                    <Clock className="h-3 w-3" />
                    In Review
                  </span>
                )}
              </div>

              <p className="text-theme-primary mt-1 break-words [overflow-wrap:anywhere] text-[13px] font-medium leading-snug sm:text-sm">
                {t.title}
              </p>

              {t.reviewNote && t.status === "pending" && (
                <p
                  className="mt-1.5 break-words [overflow-wrap:anywhere] border-l-2 pl-2.5 text-xs"
                  style={{
                    borderColor: "var(--badge-amber-text)",
                    color: "var(--badge-amber-text)",
                  }}
                >
                  Redo: {t.reviewNote}
                </p>
              )}

              {t.status === "in_review" ? (
                <div className="mt-2 space-y-2">
                  {t.proofNote && (
                    <p className="text-theme-secondary break-words [overflow-wrap:anywhere] border-l-2 border-[var(--card-border)] pl-2.5 text-xs italic">
                      &ldquo;{t.proofNote}&rdquo;
                    </p>
                  )}
                  {t.proofUrl && (
                    <img
                      src={t.proofUrl}
                      alt="Submitted proof"
                      onClick={() =>
                        setLightbox({
                          url: t.proofUrl!,
                          caption: t.proofNote || t.title,
                        })
                      }
                      className="max-h-44 w-full cursor-zoom-in rounded-xl border border-[var(--subcard-border)] object-cover"
                    />
                  )}
                </div>
              ) : activeTaskId === t._id ? (
                <div className="festive-subcard mt-2.5 space-y-2 rounded-xl border p-2.5">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={
                      t.taskType === "mom"
                        ? "Proof note (required if no photo)..."
                        : "Optional note..."
                    }
                    className="theme-input h-9 w-full rounded-lg border px-2.5 text-xs"
                  />

                  <ImageDropzone
                    file={file}
                    previewUrl={previewUrl}
                    onChange={setFile}
                    label={
                      t.taskType === "mom"
                        ? "Tap or drop proof photo (or add note)"
                        : "Tap or drop proof photo (optional)"
                    }
                    compact
                  />

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleComplete(t._id)}
                      className="h-8 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {busy
                        ? "Sending..."
                        : t.taskType === "mom"
                          ? "Submit ✓"
                          : "Done ✓"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTaskId(null);
                        setFile(null);
                        setNote("");
                        setError(null);
                      }}
                      className="theme-pill h-8 rounded-lg px-3 text-xs font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTaskId(t._id);
                      setError(null);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {t.taskType === "mom" ? "Submit Proof" : "Mark Done"}
                  </button>
                  {t.taskType === "anonymous" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSkip(t._id)}
                      className="theme-pill inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--subcard-border)] px-2.5 text-xs font-semibold"
                    >
                      <SkipForward className="h-3 w-3" />
                      Skip
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Collapsible Completed / Skipped History */}
      {closedTasks.length > 0 && (
        <div className="festive-subcard overflow-hidden rounded-2xl border">
          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
          >
            <span className="text-theme-primary text-xs font-bold sm:text-sm">
              ✅ Completed ({closedTasks.length})
            </span>
            {showCompleted ? (
              <ChevronUp className="text-theme-muted h-4 w-4" />
            ) : (
              <ChevronDown className="text-theme-muted h-4 w-4" />
            )}
          </button>

          {showCompleted && (
            <div className="divide-y divide-[var(--subcard-border)] border-t border-[var(--subcard-border)]">
              {closedTasks.map((t) => (
                <div key={t._id} className="px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="font-semibold"
                        style={{
                          color:
                            t.taskType === "mom"
                              ? "var(--badge-red-text)"
                              : "var(--badge-emerald-text)",
                        }}
                      >
                        {t.taskType === "mom" ? "Secret Mom" : "Secret Elf"}
                      </span>
                      <span className="text-theme-muted">
                        · {formatFriendlyDay(t.dayKey)}
                      </span>
                    </div>
                    {t.status === "skipped" ? (
                      <span className="text-theme-muted font-medium">
                        Skipped
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 font-medium"
                        style={{ color: "var(--badge-emerald-text)" }}
                      >
                        <CheckCircle2 className="h-3 w-3" /> Done
                      </span>
                    )}
                  </div>
                  <p className="text-theme-primary mt-0.5 break-words [overflow-wrap:anywhere] text-[13px] leading-snug">
                    {t.title}
                  </p>
                  {t.proofNote && (
                    <p className="text-theme-secondary mt-1 break-words [overflow-wrap:anywhere] border-l-2 border-[var(--card-border)] pl-2.5 text-xs italic">
                      &ldquo;{t.proofNote}&rdquo;
                    </p>
                  )}
                  {t.proofUrl && (
                    <img
                      src={t.proofUrl}
                      alt="Task proof"
                      onClick={() =>
                        setLightbox({
                          url: t.proofUrl!,
                          caption: t.proofNote || t.title,
                        })
                      }
                      className="mt-2 max-h-44 w-full cursor-zoom-in rounded-xl border border-[var(--subcard-border)] object-cover"
                    />
                  )}
                  <div className="mt-1.5">
                    <ReactionBar
                      reactions={t.reactions}
                      myReactions={t.myReactions}
                      compact
                      onReact={(reaction) =>
                        void reactToTask({
                          sessionToken,
                          taskId: t._id,
                          reaction,
                        })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ImageLightbox
        imageUrl={lightbox?.url ?? null}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
