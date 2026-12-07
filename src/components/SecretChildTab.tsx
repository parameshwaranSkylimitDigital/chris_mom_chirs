import { Suspense, lazy, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dices,
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { pickRandomTaskIdea } from "../lib/taskIdeas";
import { formatErrorMessage } from "../lib/errors";
import { formatFriendlyDay } from "../lib/dates";
import { GlossyGiftBoxVector, PineTreeVector } from "./ChristmasVectors";
import { ImageLightbox } from "./ImageLightbox";
import { SearchableSelect } from "./SearchableSelect";

const ChristmasScene3D = lazy(() =>
  import("./ChristmasScene3D").then((m) => ({
    default: m.ChristmasScene3D,
  }))
);

export interface OneTimeReveal {
  childRealName: string;
  childLocationName: string;
  childAliasForMom: string;
}

export interface ChildTaskReviewItem {
  _id: Id<"tasks">;
  dayKey: string;
  title: string;
  status: "pending" | "in_review" | "done" | "skipped";
  proofUrl: string | null;
  proofNote: string | null;
  reviewNote: string | null;
}

interface SecretChildTabProps {
  sessionToken: string;
  myId: Id<"members">;
  locations: string[];
  creditsRemaining: number;
  eventPhase: "setup" | "drawn" | "ended";
  lobby: { totalMembers: number; onboardedCount: number };
  myMatch:
    | null
    | { status: "ready_to_unwrap" }
    | {
        status: "codename_only";
        childAliasForMom: string;
        momTasksSentToday: number;
        maxMomTasksPerDay: number;
        anonCreditUsedToday: boolean;
      };
  myChildTasks: ChildTaskReviewItem[];
  oneTimeReveal: OneTimeReveal | null;
  setOneTimeReveal: (val: OneTimeReveal | null) => void;
}

export function SecretChildTab({
  sessionToken,
  myId,
  locations,
  creditsRemaining,
  eventPhase,
  lobby,
  myMatch,
  myChildTasks,
  oneTimeReveal,
  setOneTimeReveal,
}: SecretChildTabProps) {
  const unwrapMyMatch = useMutation(api.match.unwrapMyMatch);
  const sendMomTask = useMutation(api.tasks.sendMomTask);
  const sendAnonTask = useMutation(api.tasks.sendAnonymousCreditTask);
  const reviewChildTask = useMutation(api.tasks.reviewChildTask);
  const board = useQuery(api.tasks.getDailyTasksDashboard, { sessionToken });

  const [confirmReady, setConfirmReady] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPassword, setTaskPassword] = useState("");
  const [showTaskPw, setShowTaskPw] = useState(false);
  const [taskFeedback, setTaskFeedback] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);

  // Anonymous Elf Credit state (collapsible inside My Child)
  const [elfOpen, setElfOpen] = useState(false);
  const [elfTargetId, setElfTargetId] = useState("");
  const [elfTitle, setElfTitle] = useState("");
  const [elfPassword, setElfPassword] = useState("");
  const [showElfPw, setShowElfPw] = useState(false);
  const [elfFeedback, setElfFeedback] = useState<string | null>(null);
  const [elfError, setElfError] = useState<string | null>(null);
  const [redoTaskId, setRedoTaskId] = useState<Id<"tasks"> | null>(null);
  const [redoReason, setRedoReason] = useState("");
  const [lightbox, setLightbox] = useState<{
    url: string;
    caption: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleUnwrap() {
    if (!confirmReady) {
      setConfirmReady(true);
      return;
    }
    setTaskError(null);
    setBusy(true);
    try {
      const res = await unwrapMyMatch({ sessionToken });
      setOneTimeReveal(res);
      setConfirmReady(false);
      void confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
      });
    } catch (err) {
      setTaskError(formatErrorMessage(err, "Could not unwrap"));
    } finally {
      setBusy(false);
    }
  }

  async function handleSendTask(e: FormEvent) {
    e.preventDefault();
    setTaskError(null);
    setTaskFeedback(null);
    setBusy(true);
    try {
      await sendMomTask({
        sessionToken,
        title: taskTitle,
        taskPassword,
      });
      setTaskTitle("");
      setTaskPassword("");
      setTaskFeedback("Task sent to your secret child! 🎄");
    } catch (err) {
      setTaskError(formatErrorMessage(err, "Failed to send task"));
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(
    taskId: Id<"tasks">,
    decision: "approve" | "redo"
  ) {
    setTaskError(null);
    setBusy(true);
    try {
      await reviewChildTask({
        sessionToken,
        taskId,
        decision,
        reviewNote: decision === "redo" ? redoReason || undefined : undefined,
      });
      setRedoTaskId(null);
      setRedoReason("");
    } catch (err) {
      setTaskError(formatErrorMessage(err, "Review action failed"));
    } finally {
      setBusy(false);
    }
  }

  async function handleSendElf(e: FormEvent) {
    e.preventDefault();
    if (!elfTargetId) {
      setElfError("Please pick a teammate");
      return;
    }
    setElfError(null);
    setElfFeedback(null);
    setBusy(true);
    try {
      const res = await sendAnonTask({
        sessionToken,
        targetMemberId: elfTargetId as Id<"members">,
        title: elfTitle,
        taskPassword: elfPassword,
      });
      setElfTargetId("");
      setElfTitle("");
      setElfPassword("");
      setElfOpen(false);
      setElfFeedback(
        `Anonymous Elf task sent! Credits left: ${res.creditsRemaining} ✨`
      );
    } catch (err) {
      setElfError(formatErrorMessage(err, "Could not send task"));
    } finally {
      setBusy(false);
    }
  }

  if (oneTimeReveal) {
    return (
      <div className="festive-card rounded-3xl border-2 border-amber-400/70 p-6 text-center shadow-xl sm:p-8">
        <Sparkles className="mx-auto mb-2 h-8 w-8 text-amber-400" />
        <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
          One-Time Reveal — Memorize This!
        </p>
        <h2 className="text-theme-primary mt-2 text-2xl font-extrabold">
          {oneTimeReveal.childRealName}
        </h2>
        <p className="mt-1 text-sm font-semibold text-emerald-400">
          Office: {oneTimeReveal.childLocationName}
        </p>
        <div className="festive-subcard mx-auto mt-4 max-w-md rounded-2xl border p-4 text-xs">
          <p className="text-theme-secondary">
            For shoulder-surfing privacy, once you close this screen, your child
            will only appear under their secret codename:{" "}
            <strong className="text-amber-400">
              {oneTimeReveal.childAliasForMom}
            </strong>
            . (Their own screen shows a completely different codename!)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOneTimeReveal(null)}
          className="mt-5 rounded-xl bg-red-700 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-red-800"
        >
          Got It, Hide Real Name 🔒
        </button>
      </div>
    );
  }

  if (eventPhase === "setup" || !myMatch) {
    return (
      <div className="festive-card rounded-3xl border p-6 text-center shadow-sm sm:p-8">
        <Suspense
          fallback={
            <div className="festive-subcard mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border text-3xl">
              🎄
            </div>
          }
        >
          <ChristmasScene3D variant="snowman" heightClass="h-36" />
        </Suspense>
        <h2 className="text-theme-primary text-lg font-bold">
          Waiting for the Christmas Draw
        </h2>
        <p className="text-theme-secondary mt-1 text-sm">
          {lobby.onboardedCount} of {lobby.totalMembers} teammates have joined
          across the offices.
        </p>
        <p className="text-theme-muted mt-3 text-xs">
          Once the Admin runs the blind one-time draw, your wrapped gift box
          will appear right here!
        </p>
      </div>
    );
  }

  if (myMatch.status === "ready_to_unwrap") {
    return (
      <div className="festive-card rounded-3xl border p-6 text-center shadow-sm sm:p-10">
        <Suspense
          fallback={
            <button
              type="button"
              disabled={busy}
              onClick={handleUnwrap}
              className="animate-gift-wobble festive-subcard mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border shadow-lg transition hover:scale-105"
            >
              <GlossyGiftBoxVector className="h-20 w-20" />
            </button>
          }
        >
          <ChristmasScene3D variant="gift" heightClass="h-40" />
        </Suspense>
        <h2 className="text-theme-primary mt-2 text-xl font-bold">
          Your Secret Chris Is Ready!
        </h2>
        <p className="text-theme-secondary mx-auto mt-1 max-w-sm text-xs">
          Make sure nobody is looking over your shoulder. You will see their
          real name <strong>only once</strong> before it switches to a secret
          codename.
        </p>
        {taskError && (
          <p className="badge-red mx-auto mt-3 max-w-sm rounded-xl border px-3 py-2 text-xs font-medium">
            {taskError}
          </p>
        )}
        {confirmReady ? (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleUnwrap}
              className="rounded-xl bg-red-700 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-red-800 disabled:opacity-60"
            >
              {busy ? "Unwrapping..." : "Yes, Nobody Is Peeking — Reveal 🎁"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReady(false)}
              className="theme-pill rounded-xl border border-[var(--subcard-border)] px-4 py-2.5 text-xs font-semibold"
            >
              Wait
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleUnwrap}
            className="mt-5 rounded-xl bg-red-700 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-red-800 disabled:opacity-60"
          >
            Unwrap Once 🎁
          </button>
        )}
      </div>
    );
  }

  const awaitingReview = myChildTasks.filter((t) => t.status === "in_review");

  return (
    <div className="space-y-4">
      <div className="festive-card rounded-2xl border p-3.5 shadow-sm sm:rounded-3xl sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <PineTreeVector className="hidden h-9 w-9 shrink-0 sm:block" />
            <div className="min-w-0">
              <p className="text-theme-muted text-[10px] font-semibold uppercase tracking-wider">
                Secret Child
              </p>
              <h2 className="truncate text-base font-bold text-amber-400 sm:text-lg">
                🎭 {myMatch.childAliasForMom}
              </h2>
            </div>
          </div>
          <span className="badge-emerald shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold">
            {myMatch.momTasksSentToday}/{myMatch.maxMomTasksPerDay} today
          </span>
        </div>

        {taskFeedback && (
          <p className="badge-emerald mt-2.5 rounded-xl border px-3 py-1.5 text-xs font-medium">
            {taskFeedback}
          </p>
        )}
        {taskError && (
          <p className="badge-red mt-2.5 rounded-xl border px-3 py-1.5 text-xs font-medium">
            {taskError}
          </p>
        )}

        {eventPhase === "drawn" && (
          <form
            onSubmit={handleSendTask}
            autoComplete="off"
            className="mt-3 space-y-2"
          >
            <div className="relative">
              <input
                type="text"
                name="mom-task-title"
                autoComplete="off"
                required
                maxLength={160}
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Write a fun task..."
                className="theme-input h-9 w-full rounded-xl border pl-3 pr-9 text-xs focus:border-amber-400 focus:outline-none sm:h-10 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setTaskTitle(pickRandomTaskIdea(taskTitle))}
                title="Random idea"
                aria-label="Random task idea"
                className="text-theme-muted absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 transition hover:text-amber-400"
              >
                <Dices className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <KeyRound className="text-theme-muted pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2" />
                <input
                  type={showTaskPw ? "text" : "password"}
                  name="mom-task-secret"
                  autoComplete="new-password"
                  required
                  value={taskPassword}
                  onChange={(e) => setTaskPassword(e.target.value)}
                  placeholder="Task password"
                  className="theme-input h-9 w-full rounded-xl border pl-8 pr-8 text-xs focus:border-amber-400 focus:outline-none sm:h-10 sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowTaskPw((v) => !v)}
                  aria-label={showTaskPw ? "Hide password" : "Show password"}
                  className="text-theme-muted absolute right-2.5 top-1/2 -translate-y-1/2"
                >
                  {showTaskPw ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <button
                type="submit"
                disabled={
                  busy || myMatch.momTasksSentToday >= myMatch.maxMomTasksPerDay
                }
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-red-700 px-3.5 text-xs font-semibold text-white shadow hover:bg-red-800 disabled:opacity-50 sm:h-10 sm:px-4 sm:text-sm"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Review Child's Submitted Tasks */}
      {awaitingReview.length > 0 && (
        <div className="festive-card space-y-3 rounded-3xl border border-amber-400/50 p-5 shadow-sm">
          <h3 className="text-theme-primary text-sm font-bold">
            👀 Review {myMatch.childAliasForMom}&apos;s Proof (
            {awaitingReview.length})
          </h3>
          {awaitingReview.map((t) => (
            <div
              key={t._id}
              className="festive-subcard space-y-2.5 rounded-2xl border p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-theme-primary text-sm font-semibold">
                  {t.title}
                </p>
                <span className="text-theme-muted text-[11px]">
                  {formatFriendlyDay(t.dayKey)}
                </span>
              </div>
              {t.proofNote && (
                <p className="text-theme-secondary text-xs italic">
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
                  className="max-h-48 cursor-zoom-in rounded-xl border border-[var(--subcard-border)] object-cover"
                />
              )}

              {redoTaskId === t._id ? (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={redoReason}
                    onChange={(e) => setRedoReason(e.target.value)}
                    placeholder="Reason to redo (e.g. Missing the Santa hat!)"
                    className="theme-input h-9 w-full rounded-xl border px-3 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReview(t._id, "redo")}
                      className="badge-red rounded-xl border px-3 py-1.5 text-xs font-semibold"
                    >
                      Send Back ↩
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRedoTaskId(null);
                        setRedoReason("");
                      }}
                      className="theme-pill rounded-xl px-3 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleReview(t._id, "approve")}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Close
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setRedoTaskId(t._id)}
                    className="theme-pill inline-flex items-center gap-1 rounded-xl border border-[var(--subcard-border)] px-3 py-1.5 text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Ask for Redo
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ImageLightbox
        imageUrl={lightbox?.url ?? null}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />

      {/* Anonymous Elf Credits (5 Credits Total, Max 1/Day) */}
      {eventPhase === "drawn" && (
        <div className="festive-subcard rounded-2xl border p-3.5 sm:rounded-3xl sm:p-4">
          <button
            type="button"
            onClick={() => setElfOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span className="text-theme-primary truncate text-xs font-bold sm:text-sm">
                Elf Task
              </span>
              <span className="text-theme-muted shrink-0 text-[11px]">
                ·{" "}
                {myMatch.anonCreditUsedToday
                  ? "Used today ✓"
                  : `${creditsRemaining}/5 left`}
              </span>
            </div>
            {elfOpen ? (
              <ChevronUp className="text-theme-muted h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="text-theme-muted h-4 w-4 shrink-0" />
            )}
          </button>

          {elfFeedback && (
            <p className="badge-emerald mt-2 rounded-xl border px-3 py-1.5 text-xs font-medium">
              {elfFeedback}
            </p>
          )}
          {elfError && (
            <p className="badge-red mt-2 rounded-xl border px-3 py-1.5 text-xs font-medium">
              {elfError}
            </p>
          )}

          {elfOpen && !myMatch.anonCreditUsedToday && creditsRemaining > 0 && (
            <form
              onSubmit={handleSendElf}
              autoComplete="off"
              className="mt-2.5 space-y-2 border-t border-[var(--subcard-border)] pt-2.5"
            >
              <SearchableSelect
                value={elfTargetId}
                onChange={setElfTargetId}
                placeholder="Pick a teammate..."
                searchPlaceholder="Search teammate or office..."
                options={(board?.memberBadges ?? [])
                  .filter((m) => m.memberId !== myId && !m.hasAnonToday)
                  .map((m) => ({
                    value: m.memberId,
                    label: m.name,
                    sublabel: locations[m.locationIndex] ?? "Office",
                  }))}
              />
              <div className="relative">
                <input
                  type="text"
                  name="elf-task-title"
                  autoComplete="off"
                  required
                  maxLength={160}
                  value={elfTitle}
                  onChange={(e) => setElfTitle(e.target.value)}
                  placeholder="Write an anonymous task..."
                  className="theme-input h-9 w-full rounded-xl border pl-3 pr-9 text-xs focus:border-amber-400 focus:outline-none sm:h-10 sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setElfTitle(pickRandomTaskIdea(elfTitle))}
                  title="Random idea"
                  aria-label="Random elf task idea"
                  className="text-theme-muted absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 transition hover:text-amber-400"
                >
                  <Dices className="h-4 w-4" />
                </button>
              </div>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <KeyRound className="text-theme-muted pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2" />
                  <input
                    type={showElfPw ? "text" : "password"}
                    name="elf-task-secret"
                    autoComplete="new-password"
                    required
                    value={elfPassword}
                    onChange={(e) => setElfPassword(e.target.value)}
                    placeholder="Task password"
                    className="theme-input h-9 w-full rounded-xl border pl-8 pr-8 text-xs focus:border-amber-400 focus:outline-none sm:h-10 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowElfPw((v) => !v)}
                    aria-label={showElfPw ? "Hide password" : "Show password"}
                    className="text-theme-muted absolute right-2.5 top-1/2 -translate-y-1/2"
                  >
                    {showElfPw ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 sm:h-10 sm:px-4 sm:text-sm"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
