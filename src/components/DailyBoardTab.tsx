import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { formatFriendlyDay, shiftIsoDay, todayIsoDay } from "../lib/dates";
import { ReactionBar } from "./ReactionBar";
import { ImageLightbox } from "./ImageLightbox";

interface DailyBoardTabProps {
  sessionToken: string;
  myId: Id<"members">;
  locations: string[];
}

const STATUS_META: Record<string, { label: string; color: string }> = {
  pending: {
    label: "Pending",
    color: "var(--badge-red-text)",
  },
  submitted: {
    label: "In Review ⏳",
    color: "var(--badge-amber-text)",
  },
  approved: {
    label: "Done ✓",
    color: "var(--badge-emerald-text)",
  },
  rejected: {
    label: "Needs Redo",
    color: "var(--badge-red-text)",
  },
  skipped: {
    label: "Skipped",
    color: "var(--text-muted)",
  },
};

export function DailyBoardTab({
  sessionToken,
  myId,
  locations,
}: DailyBoardTabProps) {
  const [dayKey, setDayKey] = useState(todayIsoDay);
  const [feedLimit, setFeedLimit] = useState(8);
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    caption?: string;
  } | null>(null);

  const dashboard = useQuery(api.tasks.getDailyTasksDashboard, {
    sessionToken,
    dayKey,
  });

  const reactToTask = useMutation(api.tasks.reactToTask);

  const today = todayIsoDay();
  const isToday = dayKey === today;

  const tasks = dashboard?.tasks ?? [];
  const visibleTasks = tasks.slice(0, feedLimit);
  const hasMoreTasks = tasks.length > feedLimit;

  return (
    <div className="min-w-0 space-y-2">
      {/* Compact Date Stepper */}
      <div className="flex items-center">
        <div className="theme-input inline-flex items-center rounded-full border px-0.5 py-0.5">
          <button
            type="button"
            onClick={() => {
              setDayKey((d) => shiftIsoDay(d, -1));
              setFeedLimit(8);
            }}
            className="text-theme-primary flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold transition-colors hover:opacity-80"
            aria-label="Previous day"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => {
              setDayKey(today);
              setFeedLimit(8);
            }}
            className="text-theme-primary px-2 text-[11px] font-semibold"
          >
            {isToday ? "Today" : formatFriendlyDay(dayKey)}
          </button>
          <button
            type="button"
            onClick={() => {
              setDayKey((d) => shiftIsoDay(d, 1));
              setFeedLimit(8);
            }}
            disabled={isToday}
            className="text-theme-primary flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold transition-colors hover:opacity-80 disabled:opacity-35"
            aria-label="Next day"
          >
            ›
          </button>
        </div>
      </div>

      {/* Task Feed */}
      {dashboard === undefined ? (
        <div className="festive-card text-theme-muted rounded-2xl border p-6 text-center text-sm">
          Loading daily board...
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="festive-card rounded-2xl border p-8 text-center">
          <div className="mb-2 text-2xl">🎄</div>
          <p className="text-theme-primary text-sm font-medium">
            No tasks posted for {isToday ? "today" : formatFriendlyDay(dayKey)}.
          </p>
          <p className="text-theme-muted mt-1 text-xs">
            Secret Parents can assign tasks from the My Child tab.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="festive-card divide-y divide-[var(--subcard-border)] overflow-hidden rounded-2xl border">
            {visibleTasks.map((task) => {
              const meta = STATUS_META[task.status] ?? STATUS_META.pending;
              const isElf = task.taskType === "anonymous";
              const officeName =
                locations[task.receiverLocationIndex] ??
                `Office ${task.receiverLocationIndex + 1}`;
              const initial =
                task.receiverName.trim().charAt(0).toUpperCase() || "?";

              return (
                <article
                  key={task._id}
                  className="flex min-w-0 gap-2.5 px-3 py-2.5 sm:px-4 sm:py-3"
                >
                  <div
                    className="festive-subcard text-theme-secondary mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold"
                    aria-hidden="true"
                  >
                    {initial}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="text-theme-primary truncate text-[13px] font-semibold">
                        {task.receiverName}
                        {task.receiverId === myId ? " (You)" : ""}
                      </span>
                      <span className="text-theme-muted truncate text-[11px]">
                        · {officeName}
                      </span>
                      {isElf && (
                        <span
                          className="badge-emerald inline-flex shrink-0 items-center gap-0.5 rounded-full border px-1.5 py-0 text-[10px] font-semibold leading-4"
                          title="Anonymous Elf Task"
                        >
                          🧝 Elf
                        </span>
                      )}
                      <span
                        className="ml-auto shrink-0 text-[11px] font-medium"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <p className="text-theme-primary mt-0.5 break-words [overflow-wrap:anywhere] text-[13px] leading-snug sm:text-sm">
                      {task.title}
                    </p>

                    {task.proofUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxImage({
                            url: task.proofUrl!,
                            caption: `${task.receiverName}: ${task.title}`,
                          })
                        }
                        className="mt-2 block w-full overflow-hidden rounded-xl border border-[var(--subcard-border)]"
                      >
                        <img
                          src={task.proofUrl}
                          alt={`Proof from ${task.receiverName}`}
                          className="max-h-56 w-full object-cover"
                          loading="lazy"
                        />
                      </button>
                    )}

                    {task.proofNote && (
                      <p className="text-theme-secondary mt-1.5 break-words [overflow-wrap:anywhere] border-l-2 border-[var(--card-border)] pl-2.5 text-xs italic">
                        "{task.proofNote}"
                      </p>
                    )}

                    <div className="mt-1.5">
                      <ReactionBar
                        reactions={task.reactions}
                        myReactions={task.myReactions}
                        compact
                        onReact={(reaction) =>
                          void reactToTask({
                            sessionToken,
                            taskId: task._id,
                            reaction,
                          })
                        }
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMoreTasks && (
            <button
              type="button"
              onClick={() => setFeedLimit((n) => n + 10)}
              className="festive-card text-theme-secondary w-full rounded-xl border py-2.5 text-xs font-semibold transition-colors hover:opacity-80"
            >
              Load More ({tasks.length - visibleTasks.length} remaining)
            </button>
          )}
        </div>
      )}

      <ImageLightbox
        imageUrl={lightboxImage?.url ?? null}
        caption={lightboxImage?.caption}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
}
