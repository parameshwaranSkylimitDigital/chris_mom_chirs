import { Suspense, lazy, useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Gift, Lock, Sparkles } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { getMemberSessionToken, setMemberSessionToken } from "../lib/session";
import { formatErrorMessage } from "../lib/errors";
import { formatDateRange } from "../lib/dates";
import { SearchableSelect } from "../components/SearchableSelect";

const ChristmasScene3D = lazy(() =>
  import("../components/ChristmasScene3D").then((m) => ({
    default: m.ChristmasScene3D,
  }))
);

export function LandingPage() {
  const navigate = useNavigate();
  const landing = useQuery(api.auth.getPublicLanding);
  const loginWithPin = useMutation(api.auth.memberLoginWithPin);

  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [pin, setPin] = useState("");
  const [taskPassword, setTaskPassword] = useState("");
  const [showTaskPassword, setShowTaskPassword] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getMemberSessionToken()) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedMemberId) {
      setError("Please select your name");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await loginWithPin({
        memberId: selectedMemberId as Id<"members">,
        pin,
        taskPassword: needsOnboarding ? taskPassword : undefined,
      });
      if (res.needsOnboarding) {
        setNeedsOnboarding(true);
        setLoading(false);
        return;
      }
      setMemberSessionToken(res.sessionToken);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(formatErrorMessage(err, "Sign-in failed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-5.5rem)] max-w-lg flex-col justify-center px-4 py-6">
      <div className="festive-card rounded-3xl border shadow-2xl">
        <div className="candy-stripe h-1.5 w-full rounded-t-3xl" />
        <div className="p-6 sm:p-8">
          <div className="mb-4 text-center">
            <Suspense
              fallback={
                <div className="mx-auto mb-2 flex h-32 items-center justify-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-red-600 to-red-700 text-white shadow-md">
                    <Gift className="h-7 w-7" />
                  </div>
                </div>
              }
            >
              <ChristmasScene3D heightClass="h-36" />
            </Suspense>
            <h1 className="text-theme-primary text-2xl font-bold tracking-tight sm:text-3xl">
              {landing ? landing.title : "Chris Mom / Chris"}
            </h1>
            <p className="text-theme-secondary mt-1.5 text-sm">
              {landing
                ? `${landing.locations.join(" · ")} • ${formatDateRange(landing.startDate, landing.endDate)}`
                : "Office Christmas Gift Exchange & Daily Fun"}
            </p>
          </div>

          {landing === undefined ? (
            <p className="text-theme-muted py-6 text-center text-sm">
              Loading holiday workshop...
            </p>
          ) : landing === null ? (
            <div className="badge-amber rounded-2xl border p-5 text-center">
              <Sparkles className="mx-auto mb-2 h-6 w-6" />
              <p className="text-sm font-semibold">
                Event setup hasn&apos;t started yet!
              </p>
              <p className="mt-1 text-xs opacity-90">
                Ask your organizer to finish setting up the event.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="member-select"
                  className="text-theme-secondary mb-1.5 block text-sm font-medium"
                >
                  Who are you?
                </label>
                <SearchableSelect
                  id="member-select"
                  value={selectedMemberId}
                  onChange={(val) => {
                    setSelectedMemberId(val);
                    setNeedsOnboarding(false);
                    setError(null);
                  }}
                  placeholder="Select your name..."
                  searchPlaceholder="Search name or office..."
                  options={landing.members.map((m) => ({
                    value: m._id,
                    label: m.name,
                    sublabel: landing.locations[m.locationIndex] ?? "Office",
                  }))}
                />
              </div>

              <div>
                <label
                  htmlFor="pin-input"
                  className="text-theme-secondary mb-1.5 block text-sm font-medium"
                >
                  4-Digit PIN
                </label>
                <div className="relative">
                  <Lock className="text-theme-muted pointer-events-none absolute left-3.5 top-3 h-4 w-4" />
                  <input
                    id="pin-input"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Enter your 4-digit PIN"
                    className="theme-input w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <p className="text-theme-muted mt-1 text-[11px]">
                  Sent by your organizer or included with your invite link.
                </p>
              </div>

              {needsOnboarding && (
                <div className="badge-emerald rounded-2xl border p-4">
                  <p className="text-xs font-bold uppercase tracking-wider">
                    Step 2 of 2: PIN Verified!
                  </p>
                  <label
                    htmlFor="task-pw-input"
                    className="mt-1 block text-sm font-semibold"
                  >
                    Create Your Task Password (4–7 letters)
                  </label>
                  <p className="mb-2.5 text-xs opacity-90">
                    You&apos;ll use this secret word whenever sending a task or
                    clue. Ask your Admin to reset if ever forgotten.
                  </p>
                  <div className="relative">
                    <input
                      id="task-pw-input"
                      type={showTaskPassword ? "text" : "password"}
                      minLength={4}
                      maxLength={7}
                      pattern="[A-Za-z]{4,7}"
                      required
                      value={taskPassword}
                      onChange={(e) => setTaskPassword(e.target.value)}
                      placeholder="e.g. holly or santa"
                      className="theme-input w-full rounded-xl border px-3.5 py-2 pr-10 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTaskPassword((v) => !v)}
                      aria-label={
                        showTaskPassword ? "Hide password" : "Show password"
                      }
                      className="text-theme-muted absolute right-3 top-2.5"
                    >
                      {showTaskPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <p className="badge-red rounded-xl border px-3 py-2 text-xs font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-red-700 to-red-600 py-3 text-sm font-semibold text-white shadow-md transition hover:from-red-800 hover:to-red-700 disabled:opacity-60"
              >
                {loading
                  ? "Checking..."
                  : needsOnboarding
                    ? "Finish Setup & Enter 🎄"
                    : "Enter Workshop 🎄"}
              </button>
            </form>
          )}

          <div className="text-theme-muted mt-6 border-t border-[var(--subcard-border)] pt-4 text-center text-xs">
            Have a personal invite link? Open it directly in your browser!
          </div>
        </div>
      </div>
    </div>
  );
}
