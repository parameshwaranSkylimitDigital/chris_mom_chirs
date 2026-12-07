import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Sparkles } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { setMemberSessionToken } from "../lib/session";
import { formatErrorMessage } from "../lib/errors";

export function JoinPage() {
  const { token = "" } = useParams();
  const navigate = useNavigate();

  const invite = useQuery(api.auth.getInviteInfo, { inviteToken: token });
  const completeOnboarding = useMutation(api.auth.completeInviteOnboarding);

  const [taskPassword, setTaskPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await completeOnboarding({
        inviteToken: token,
        taskPassword,
      });
      setMemberSessionToken(res.sessionToken);
      navigate("/dashboard");
    } catch (err) {
      setError(formatErrorMessage(err, "Could not complete setup"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-5.5rem)] max-w-md flex-col justify-center px-4 py-6">
      <div className="festive-card overflow-hidden rounded-3xl border shadow-2xl">
        <div className="candy-stripe h-1.5 w-full" />
        <div className="p-6 sm:p-8">
          {invite === undefined ? (
            <p className="text-theme-muted py-8 text-center text-sm">
              Verifying your Christmas invite...
            </p>
          ) : invite === null ? (
            <div className="text-center">
              <h1 className="text-theme-primary text-xl font-bold">
                Invite Link Expired or Used
              </h1>
              <p className="text-theme-secondary mt-2 text-sm">
                Personal invite links are single-use for your security. Sign in
                on the home page with your 4-digit PIN, or ask the Admin for a
                reset.
              </p>
              <Link
                to="/"
                className="mt-5 inline-block rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
              >
                Go to Sign-In
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow">
                  <Sparkles className="h-6 w-6" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  {invite.eventTitle}
                </p>
                <h1 className="text-theme-primary mt-1 text-2xl font-bold">
                  Welcome, {invite.memberName}! 🎄
                </h1>
                <p className="text-theme-secondary mt-1 text-sm">
                  Office:{" "}
                  <span className="font-medium">{invite.locationName}</span>
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="badge-amber rounded-2xl border p-4 text-xs">
                  Create a secret <strong>4 to 7 letter word</strong> (letters
                  A–Z only). You&apos;ll enter it whenever you send a task or
                  clue, protecting your account if you leave your screen open.
                </div>

                <div>
                  <label
                    htmlFor="join-task-pw"
                    className="text-theme-secondary mb-1.5 block text-sm font-medium"
                  >
                    Your Task Password (4–7 letters)
                  </label>
                  <div className="relative">
                    <KeyRound className="text-theme-muted pointer-events-none absolute left-3.5 top-3 h-4 w-4" />
                    <input
                      id="join-task-pw"
                      type={showPassword ? "text" : "password"}
                      minLength={4}
                      maxLength={7}
                      pattern="[A-Za-z]{4,7}"
                      required
                      value={taskPassword}
                      onChange={(e) => setTaskPassword(e.target.value)}
                      placeholder="e.g. ginger"
                      className="theme-input w-full rounded-xl border py-2.5 pl-10 pr-10 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="text-theme-muted absolute right-3 top-3"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="badge-red rounded-xl border px-3 py-2 text-xs font-medium">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  {loading ? "Joining..." : "Join Christmas Exchange 🎁"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
