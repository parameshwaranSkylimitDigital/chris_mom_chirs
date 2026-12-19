import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import confetti from "canvas-confetti";
import { CheckCircle2, Clock, Dices, Lock, Sparkles } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { formatErrorMessage } from "../lib/errors";
import { pickRandomTaskIdea } from "../lib/taskIdeas";

interface TaskJarTabProps {
  sessionToken: string;
}

const SLIP_COLORS = [
  "#ef4444", // cranberry red
  "#22c55e", // pine green
  "#facc15", // festive gold
  "#fb7185", // berry pink
  "#34d399", // mint
  "#fbbf24", // warm amber
];

function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00";
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function ChristmasJarIllustration({
  slipCount,
  shaking,
  popping,
  status,
  canClickToPick,
  onJarClick,
}: {
  slipCount: number;
  shaking: boolean;
  popping: boolean;
  status: "idle" | "open" | "picking" | "closed";
  canClickToPick: boolean;
  onJarClick?: () => void;
}) {
  const visibleSlips = Math.min(Math.max(slipCount, 0), 18);

  return (
    <div className="relative mx-auto flex w-44 flex-col items-center select-none">
      {/* Popping Golden Scroll when drawing */}
      {popping && (
        <div className="animate-scroll-pop pointer-events-none absolute -top-4 z-20 rounded-full border-2 border-amber-300 bg-red-700 px-3 py-1 text-[11px] font-extrabold text-amber-200 shadow-lg">
          📜 Ho Ho! Dare Pulled!
        </div>
      )}

      <button
        type="button"
        disabled={!canClickToPick}
        onClick={onJarClick}
        title={canClickToPick ? "Tap to shake Santa's Jar!" : undefined}
        className={`relative focus:outline-none ${
          canClickToPick
            ? "cursor-pointer transition-transform hover:scale-105 active:scale-95"
            : "cursor-default"
        } ${shaking ? "animate-jar-shake" : ""}`}
      >
        <svg
          viewBox="0 0 180 205"
          className="h-44 w-40 drop-shadow-[0_10px_18px_rgba(153,27,27,0.28)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="jarGlass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#fecdd3" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="santaLid" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#991b1b" />
              <stop offset="50%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
          </defs>

          {/* Holly Berries & Leaves on Lid */}
          <ellipse cx="64" cy="14" rx="10" ry="5" fill="#15803d" transform="rotate(-22 64 14)" />
          <ellipse cx="116" cy="14" rx="10" ry="5" fill="#15803d" transform="rotate(22 116 14)" />
          <circle cx="90" cy="12" r="7" fill="#fbbf24" stroke="#78350f" strokeWidth="2" />
          <circle cx="82" cy="15" r="3.5" fill="#dc2626" />
          <circle cx="98" cy="15" r="3.5" fill="#dc2626" />

          {/* Candy-Cane & Santa Red Lid */}
          <rect
            x="44"
            y="18"
            width="92"
            height="18"
            rx="7"
            fill="url(#santaLid)"
            stroke="#450a0a"
            strokeWidth="3"
          />
          <rect
            x="52"
            y="34"
            width="76"
            height="10"
            rx="3.5"
            fill="#fbbf24"
            stroke="#78350f"
            strokeWidth="2.5"
          />

          {/* Frosted Christmas Jar Body */}
          <path
            d="M42 46 L138 46 L154 72 L154 176 Q154 192 136 192 L44 192 Q26 192 26 176 L26 72 Z"
            fill="url(#jarGlass)"
            stroke="#991b1b"
            strokeWidth="3.5"
          />

          {/* Rolled Christmas Dare Scrolls Inside */}
          {Array.from({ length: visibleSlips }).map((_, i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const x = 42 + col * 34 + (row % 2 === 0 ? 4 : -2);
            const y = 160 - row * 18;
            const rot = ((i * 37) % 34) - 17;
            const fill = SLIP_COLORS[i % SLIP_COLORS.length];
            return (
              <g key={i} transform={`translate(${x}, ${y}) rotate(${rot})`}>
                <rect
                  x="0"
                  y="0"
                  width="26"
                  height="14"
                  rx="4"
                  fill={fill}
                  stroke="#450a0a"
                  strokeWidth="1.8"
                />
                {/* Gold ribbon tie */}
                <rect x="10" y="0" width="5" height="14" fill="#fef08a" opacity="0.9" />
              </g>
            );
          })}

          {/* Glass Highlight */}
          <path
            d="M40 76 L40 166"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.8"
          />

          {/* Festive Gold-Trimmed Label */}
          <rect
            x="46"
            y="88"
            width="88"
            height="42"
            rx="10"
            fill="#991b1b"
            stroke="#fbbf24"
            strokeWidth="3"
            transform="rotate(-3 90 109)"
          />
          <text
            x="90"
            y="106"
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            fill="#fef3c7"
            transform="rotate(-3 90 109)"
          >
            SANTA&apos;S JAR
          </text>
          <text
            x="90"
            y="121"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            fill="#fde047"
            transform="rotate(-3 90 109)"
          >
            {status === "open"
              ? "TOSS A DARE!"
              : status === "picking"
                ? "TAP TO SHAKE!"
                : "NORTH POLE"}
          </text>
        </svg>
      </button>

      {canClickToPick && (
        <span className="mt-1 text-[11px] font-bold text-amber-400">
          👆 Tap jar or button to shake!
        </span>
      )}
    </div>
  );
}

export function TaskJarTab({ sessionToken }: TaskJarTabProps) {
  const jar = useQuery(api.jar.getMemberJarState, { sessionToken });
  const addJarTask = useMutation(api.jar.addJarTask);
  const pickFromJar = useMutation(api.jar.pickFromJar);
  const toggleJarTaskDone = useMutation(api.jar.toggleJarTaskDone);

  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [popping, setPopping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!jar?.jarClosesAt || jar.jarStatus !== "open") return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [jar?.jarClosesAt, jar?.jarStatus]);

  if (!jar) {
    return (
      <div className="festive-card text-theme-muted rounded-2xl border p-6 text-center text-xs">
        Warming up Santa&apos;s Dare Jar... 🎅
      </div>
    );
  }

  async function handleDropTask(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    setFlashMsg(null);
    setBusy(true);
    setShaking(true);
    try {
      await addJarTask({ sessionToken, title });
      setTitle("");
      setFlashMsg("Ho ho! Your dare is sealed inside Santa's Jar! 🎅✨");
    } catch (err) {
      setError(formatErrorMessage(err, "Could not toss dare into Santa's Jar"));
    } finally {
      window.setTimeout(() => setShaking(false), 550);
      setBusy(false);
    }
  }

  async function handlePick() {
    if (busy || jar?.unclaimedSlipsInJar === 0) return;
    setError(null);
    setFlashMsg(null);
    setBusy(true);
    setShaking(true);
    try {
      await new Promise((r) => window.setTimeout(r, 420));
      const picked = await pickFromJar({ sessionToken });
      setPopping(true);
      void confetti({
        particleCount: 85,
        spread: 75,
        colors: ["#dc2626", "#16a34a", "#facc15", "#ffffff"],
        origin: { y: 0.6 },
      });
      setFlashMsg(`🎁 Ho Ho Ho! Santa handed you: "${picked.title}"`);
      window.setTimeout(() => setPopping(false), 1800);
    } catch (err) {
      setError(formatErrorMessage(err, "Could not pull a dare from the jar"));
    } finally {
      setShaking(false);
      setBusy(false);
    }
  }

  async function handleToggleDone(jarTaskId: Id<"jarTasks">) {
    setError(null);
    try {
      await toggleJarTaskDone({ sessionToken, jarTaskId });
    } catch (err) {
      setError(formatErrorMessage(err, "Could not update dare"));
    }
  }

  const remainingMs = jar.jarClosesAt ? jar.jarClosesAt - nowMs : null;
  const canClickToPick =
    jar.jarStatus === "picking" &&
    jar.myPickedTasks.length < jar.maxPicks &&
    jar.unclaimedSlipsInJar > 0 &&
    !busy;

  return (
    <div className="space-y-4">
      {/* Festive Christmas Header + Interactive Jar */}
      <div className="festive-card overflow-hidden rounded-2xl border shadow-lg sm:rounded-3xl">
        <div className="candy-stripe h-1.5 w-full" />
        <div className="p-4 sm:p-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-center sm:text-left">
              <span className="badge-red inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                {jar.jarStatus === "open"
                  ? "HO HO OPEN! 🎄"
                  : jar.jarStatus === "picking"
                    ? jar.unclaimedSlipsInJar === 0
                      ? "SANTA'S BAG IS EMPTY! 🎅"
                      : "SHAKE & PULL! 🎁"
                    : jar.jarStatus === "closed"
                      ? "WORKSHOP CLOSED ❄️"
                      : "COMING SOON ✨"}
              </span>
              <h2 className="text-theme-primary mt-2 text-xl font-bold sm:text-2xl">
                Santa&apos;s Dare Jar 🎅
              </h2>
              <p className="text-theme-muted mt-1 text-xs sm:text-sm">
                {jar.jarStatus === "open"
                  ? `Toss up to ${jar.maxSubmissions} funny Christmas dares or karaoke challenges! Once sealed, no take-backs.`
                  : jar.jarStatus === "picking"
                    ? `Give Santa's jar a shake and pull ${jar.maxPicks === 1 ? "a" : jar.maxPicks} surprise dare${jar.maxPicks === 1 ? "" : "s"}!`
                    : jar.jarStatus === "closed"
                      ? "Time to perform the Christmas dares you pulled!"
                      : "Santa is still polishing the jar—hang tight!"}
              </p>

              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                <span className="badge-amber rounded-full border px-2.5 py-0.5 text-[11px] font-bold">
                  🎁 {jar.totalSlipsInJar} dares in jar
                </span>
                {jar.jarStatus === "picking" && (
                  <span className="badge-emerald rounded-full border px-2.5 py-0.5 text-[11px] font-bold">
                    ✨ {jar.unclaimedSlipsInJar} surprises left
                  </span>
                )}
                {jar.jarStatus === "open" && remainingMs !== null && (
                  <span className="badge-red inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold">
                    <Clock className="h-3 w-3" />
                    {formatCountdown(remainingMs)}
                  </span>
                )}
              </div>
            </div>

            <ChristmasJarIllustration
              slipCount={
                jar.jarStatus === "picking"
                  ? jar.unclaimedSlipsInJar
                  : jar.totalSlipsInJar
              }
              shaking={shaking}
              popping={popping}
              status={jar.jarStatus}
              canClickToPick={canClickToPick}
              onJarClick={() => void handlePick()}
            />
          </div>
        </div>
      </div>

      {flashMsg && (
        <div className="badge-amber animate-scroll-pop rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-sm sm:text-sm">
          {flashMsg}
        </div>
      )}
      {error && (
        <div className="badge-red rounded-2xl border px-4 py-2.5 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* OPEN PHASE: Toss up to 3 dares (no edit/delete) */}
      {jar.jarStatus === "open" && (
        <div className="festive-card rounded-2xl border p-4 sm:rounded-3xl sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-theme-primary text-sm font-bold">
              Toss a Christmas Dare! 🎄 ({jar.mySubmittedTasks.length} /{" "}
              {jar.maxSubmissions})
            </h3>
            <span className="text-theme-muted inline-flex items-center gap-1 text-[11px]">
              <Lock className="h-3 w-3" />
              Sealed by Santa
            </span>
          </div>

          {jar.mySubmittedTasks.length < jar.maxSubmissions ? (
            <form onSubmit={handleDropTask} className="space-y-2.5">
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={300}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Write a funny dare (sing, dance, Santa laugh...)"
                  className="theme-input h-10 w-full rounded-xl border pl-3 pr-10 text-xs focus:border-red-500 focus:outline-none sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setTitle(pickRandomTaskIdea(title))}
                  title="Random Santa dare idea"
                  aria-label="Random Santa dare idea"
                  className="text-theme-muted absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 hover:text-amber-400"
                >
                  <Dices className="h-4 w-4" />
                </button>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-gradient-to-r from-red-700 to-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow transition hover:opacity-95 active:scale-[0.99] disabled:opacity-50 sm:text-sm"
              >
                {busy ? "Sealing into Jar..." : "Drop Into Santa's Jar! 🎅"}
              </button>
            </form>
          ) : (
            <div className="badge-emerald rounded-xl border px-3 py-2 text-center text-xs font-semibold">
              All {jar.maxSubmissions} dares sealed! Wait for Santa&apos;s signal
              to start picking. 🎄
            </div>
          )}

          {jar.mySubmittedTasks.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-[var(--subcard-border)] pt-3">
              <p className="text-theme-muted text-[11px] font-semibold uppercase tracking-wider">
                Your Sealed Dares
              </p>
              {jar.mySubmittedTasks.map((s, idx) => (
                <div
                  key={s._id}
                  className="festive-subcard flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium"
                >
                  <span className="text-theme-primary min-w-0 break-words">
                    <span className="mr-1.5 font-bold text-red-500">
                      #{idx + 1}
                    </span>
                    {s.title}
                  </span>
                  <Lock className="text-theme-muted h-3.5 w-3.5 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PICKING PHASE: Shake & Pull 2 random Santa Dares */}
      {jar.jarStatus === "picking" && (
        <div className="festive-card rounded-2xl border p-4 sm:rounded-3xl sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-theme-primary text-sm font-bold">
              Your Drawn Dares ({jar.myPickedTasks.length} / {jar.maxPicks})
            </h3>
          </div>

          {jar.myPickedTasks.length < jar.maxPicks ? (
            jar.unclaimedSlipsInJar === 0 ? (
              <div className="badge-red mb-4 rounded-2xl border px-4 py-3 text-center text-xs font-bold sm:text-sm">
                🎅 Santa&apos;s Jar is Empty! All Christmas dares have already
                been pulled.
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePick()}
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-amber-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 active:scale-[0.98] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {busy
                  ? "Shaking Santa's Jar... 🎅"
                  : jar.maxPicks === 1
                    ? "Shake Santa's Jar & Pull Your Dare! 🎁"
                    : `Shake Santa's Jar & Pull Dare #${jar.myPickedTasks.length + 1}! 🎁`}
              </button>
            )
          ) : (
            <div className="badge-emerald mb-4 rounded-xl border px-3 py-2 text-center text-xs font-bold">
              {jar.maxPicks === 1
                ? "You pulled your Christmas dare! Show us what you've got! 🎄"
                : "You pulled both Christmas dares! Show us what you've got! 🎄"}
            </div>
          )}

          {jar.myPickedTasks.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {jar.myPickedTasks.map((t, idx) => (
                <div
                  key={t._id}
                  className={`animate-scroll-pop rounded-2xl border p-3.5 shadow-sm ${
                    idx === 0 ? "badge-red" : "badge-emerald"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-current/25 bg-black/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                      {idx === 0 ? "🎅 Santa's Dare #1" : "🎄 Elf Bonus #2"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleDone(t._id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition ${
                        t.completedAt
                          ? "border-emerald-400 bg-emerald-600 text-white"
                          : "border-current/30 bg-white/15 hover:bg-white/25"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {t.completedAt ? "Ho Ho Done! ✓" : "Mark Done"}
                    </button>
                  </div>
                  <p className="text-sm font-bold leading-snug">{t.title}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CLOSED PHASE: Show picked dares */}
      {jar.jarStatus === "closed" && jar.myPickedTasks.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {jar.myPickedTasks.map((t, idx) => (
            <div
              key={t._id}
              className={`rounded-2xl border p-3.5 shadow-sm ${
                idx === 0 ? "badge-red" : "badge-emerald"
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="rounded-full border border-current/25 bg-black/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                  {idx === 0 ? "🎅 Santa's Dare #1" : "🎄 Elf Bonus #2"}
                </span>
                <button
                  type="button"
                  onClick={() => void handleToggleDone(t._id)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    t.completedAt
                      ? "border-emerald-400 bg-emerald-600 text-white"
                      : "border-current/30 bg-white/15"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {t.completedAt ? "Ho Ho Done! ✓" : "Mark Done"}
                </button>
              </div>
              <p className="text-sm font-bold leading-snug">{t.title}</p>
            </div>
          ))}
        </div>
      )}

      {/* EVERYONE'S DRAWN DARES BOARD */}
      {(jar.jarStatus === "picking" || jar.jarStatus === "closed") && (
        <div className="festive-card rounded-2xl border p-4 sm:rounded-3xl sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-theme-primary text-sm font-bold sm:text-base">
              🎄 Who Pulled What From Santa&apos;s Jar
            </h3>
            <span className="badge-amber rounded-full border px-2.5 py-0.5 text-[10px] font-bold">
              🎅 {jar.everyonePicks.length} elves drew
            </span>
          </div>

          {jar.everyonePicks.length === 0 ? (
            <p className="text-theme-muted text-xs">
              Nobody has shaken Santa&apos;s Jar yet — be the first elf! 🎁
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {jar.everyonePicks.map((entry) => (
                <div
                  key={entry.memberId}
                  className="festive-subcard rounded-2xl border p-3"
                >
                  <p className="text-theme-primary mb-2 text-xs font-bold sm:text-sm">
                    🎅 {entry.memberName}
                  </p>
                  <div className="space-y-1.5">
                    {entry.tasks.map((task, idx) => (
                      <div
                        key={task._id}
                        className="festive-card flex items-start justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs"
                      >
                        <span className="text-theme-primary min-w-0 break-words">
                          <span className="mr-1 font-bold text-red-500">
                            #{idx + 1}
                          </span>
                          {task.title}
                        </span>
                        {task.completedAt && (
                          <span className="badge-emerald shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-bold">
                            Done ✓
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
