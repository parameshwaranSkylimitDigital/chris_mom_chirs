import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  EyeOff,
  Lock,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserPlus,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
  clearAdminSessionToken,
  getAdminSessionToken,
  setAdminSessionToken,
} from "../lib/session";
import { useTheme } from "../lib/theme";
import { LocationBadge } from "../components/LocationBadge";
import { ConfirmModal } from "../components/ConfirmModal";
import { formatErrorMessage } from "../lib/errors";

interface IssuedInvite {
  name: string;
  inviteToken: string;
  pin: string;
}

const PAGE_SIZE = 24;

export function AdminPage() {
  const { theme, toggleTheme } = useTheme();
  const [adminToken, setAdminToken] = useState<string | null>(() =>
    getAdminSessionToken()
  );
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const adminLogin = useMutation(api.auth.adminLogin);
  const logout = useMutation(api.auth.logout);

  const overview = useQuery(
    api.admin.getAdminOverview,
    adminToken ? { sessionToken: adminToken } : "skip"
  );
  const jarStatus = useQuery(
    api.jar.getAdminJarStatus,
    adminToken ? { sessionToken: adminToken } : "skip"
  );

  useEffect(() => {
    if (adminToken && overview === null) {
      clearAdminSessionToken();
      setAdminToken(null);
    }
  }, [adminToken, overview]);

  const upsertEvent = useMutation(api.admin.upsertEvent);
  const addMember = useMutation(api.admin.addMember);
  const resetMemberInvite = useMutation(api.admin.resetMemberInvite);
  const deleteMember = useMutation(api.admin.deleteMember);
  const runOneTimeDraw = useMutation(api.admin.runOneTimeDraw);
  const unlockReveal = useMutation(api.admin.unlockReveal);
  const deleteEvent = useMutation(api.admin.deleteEvent);
  const adminOpenJar = useMutation(api.jar.adminOpenJar);
  const adminCloseJar = useMutation(api.jar.adminCloseJar);
  const adminEndJar = useMutation(api.jar.adminEndJar);

  const [jarDuration, setJarDuration] = useState<string>("10");

  const [title, setTitle] = useState("Office Chris Mom 2026");
  const [locationInputs, setLocationInputs] = useState<string[]>([
    "HQ - Main Office",
    "North Branch",
    "South Branch",
  ]);
  const [startDate, setStartDate] = useState("2026-12-07");
  const [endDate, setEndDate] = useState("2026-12-23");

  const [memberName, setMemberName] = useState("");
  const [locationIndex, setLocationIndex] = useState(0);
  const [rosterFilter, setRosterFilter] = useState<number | "all">("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "onboarded" | "pending"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  // Collapsible sections
  const [officesOpen, setOfficesOpen] = useState(false);
  const [drawOpen, setDrawOpen] = useState(true);
  const [rosterOpen, setRosterOpen] = useState(true);

  const [lastIssued, setLastIssued] = useState<IssuedInvite | null>(null);
  const [copied, setCopied] = useState(false);
  const [editingEvent, setEditingEvent] = useState(false);
  const [confirmDrawOpen, setConfirmDrawOpen] = useState(false);
  const [confirmEarlyRevealOpen, setConfirmEarlyRevealOpen] = useState(false);
  const [confirmDeleteEventOpen, setConfirmDeleteEventOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<{
    _id: Id<"members">;
    name: string;
  } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await adminLogin({ passcode });
      setAdminSessionToken(res.sessionToken);
      setAdminToken(res.sessionToken);
    } catch (err) {
      setAuthError(formatErrorMessage(err, "Login failed"));
    }
  }

  async function handleLogout() {
    if (adminToken) {
      await logout({ sessionToken: adminToken });
    }
    clearAdminSessionToken();
    setAdminToken(null);
  }

  async function handleSaveEvent(e: FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await upsertEvent({
        sessionToken: adminToken,
        title,
        locations: locationInputs,
        startDate,
        endDate,
      });
      setEditingEvent(false);
      setStatusMsg("Event saved! Now add your participants below.");
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, "Failed to save event"));
    }
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await addMember({
        sessionToken: adminToken,
        name: memberName,
        locationIndex,
      });
      setLastIssued({
        name: memberName.trim(),
        inviteToken: res.inviteToken,
        pin: res.pin,
      });
      setMemberName("");
      setCopied(false);
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, "Failed to add member"));
    }
  }

  async function handleResetInvite(memberId: Id<"members">, name: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await resetMemberInvite({
        sessionToken: adminToken,
        memberId,
      });
      setLastIssued({
        name,
        inviteToken: res.inviteToken,
        pin: res.pin,
      });
      setCopied(false);
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, "Reset failed"));
    }
  }

  async function executeRunDraw() {
    if (!adminToken) return;
    setConfirmDrawOpen(false);
    setErrorMsg(null);
    try {
      const res = await runOneTimeDraw({ sessionToken: adminToken });
      setStatusMsg(
        `Blind draw complete for ${res.participantCount} members! Zero pairings are visible.`
      );
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, "Draw failed"));
    }
  }

  async function handleUnlockReveal(forcePartyDay = false) {
    if (!adminToken) return;
    setConfirmEarlyRevealOpen(false);
    setErrorMsg(null);
    try {
      await unlockReveal({ sessionToken: adminToken, forcePartyDay });
      setStatusMsg("Party-Day Reveal Board unlocked for all members!");
    } catch (err) {
      const msg = formatErrorMessage(err, "Failed to unlock");
      if (!forcePartyDay && msg.includes("forcePartyDay")) {
        setConfirmEarlyRevealOpen(true);
      } else {
        setErrorMsg(msg);
      }
    }
  }

  async function handleOpenJar() {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const mins = Number(jarDuration);
      await adminOpenJar({
        sessionToken: adminToken,
        durationMinutes: mins > 0 ? mins : undefined,
      });
      setStatusMsg(
        mins > 0
          ? `Task Jar opened for ${mins} minutes! Push notification sent to everyone.`
          : "Task Jar opened! Push notification sent to everyone."
      );
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, "Failed to open Task Jar"));
    }
  }

  async function handleCloseJar() {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      await adminCloseJar({ sessionToken: adminToken });
      setStatusMsg(
        "Task Jar closed! Everyone received a notification to pick 2 random tasks."
      );
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, "Failed to close Task Jar"));
    }
  }

  async function handleEndJar() {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      await adminEndJar({ sessionToken: adminToken });
      setStatusMsg("Task Jar picking ended.");
    } catch (err) {
      setErrorMsg(formatErrorMessage(err, "Failed to end Task Jar"));
    }
  }

  function copyInviteDetails(issued: IssuedInvite) {
    const url = `${window.location.origin}/join/${issued.inviteToken}`;
    const text = `🎄 You're invited to ${overview?.event?.title ?? "Chris Mom / Chris"}!\nPersonal Join Link: ${url}\nBackup 4-Digit PIN: ${issued.pin}`;
    void navigator.clipboard.writeText(text);
    setCopied(true);
  }

  if (!adminToken) {
    return (
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-5.5rem)] max-w-md flex-col justify-center px-4">
        <div className="festive-card overflow-hidden rounded-3xl border shadow-2xl">
          <div className="candy-stripe h-1.5 w-full" />
          <div className="p-6 sm:p-8">
            <div className="mb-5 text-center">
              <ShieldCheck className="mx-auto mb-2 h-10 w-10 text-red-500" />
              <h1 className="text-theme-primary text-xl font-bold">
                Admin Portal
              </h1>
              <p className="text-theme-muted mt-1 text-xs">
                Enter your organizer passcode to manage the event.
              </p>
            </div>
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="relative">
                <Lock className="text-theme-muted pointer-events-none absolute left-3.5 top-3 h-4 w-4" />
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Admin Passcode"
                  className="theme-input w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              {authError && (
                <p className="badge-red rounded-xl border px-3 py-2 text-xs font-medium">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                className="w-full rounded-xl bg-red-700 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
              >
                Sign In as Admin
              </button>
            </form>
            <div className="mt-4 text-center">
              <Link
                to="/"
                className="text-theme-muted text-xs hover:underline"
              >
                ← Back to Member Sign-In
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const locations = overview?.event?.locations ?? locationInputs;
  const filteredMembers = (overview?.members ?? []).filter((m) => {
    if (rosterFilter !== "all" && m.locationIndex !== rosterFilter) {
      return false;
    }
    if (statusFilter === "onboarded" && !m.onboarded) return false;
    if (statusFilter === "pending" && m.onboarded) return false;
    if (
      searchQuery.trim() &&
      !m.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const visibleMembers = filteredMembers.slice(0, visibleLimit);

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 py-6">
      <div className="festive-card mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4 shadow-sm sm:px-6">
        <div>
          <h1 className="text-theme-primary text-xl font-bold sm:text-2xl">
            🎅 Admin Control Center
          </h1>
          <p className="text-theme-secondary mt-0.5 flex items-center gap-1.5 text-xs">
            <EyeOff className="h-3.5 w-3.5 text-emerald-400" />
            Blind-Draw Mode: Pairings are hidden from Admin until Event End
            Date.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="theme-pill inline-flex items-center gap-1 rounded-xl border border-[var(--subcard-border)] px-3 py-1.5 text-xs font-medium"
          >
            {theme === "midnight" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" /> Light
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-600" /> Dark
              </>
            )}
          </button>
          <Link
            to="/"
            className="theme-pill rounded-xl border border-[var(--subcard-border)] px-3 py-1.5 text-xs font-medium"
          >
            Member Sign-In
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="theme-pill rounded-xl border border-[var(--subcard-border)] px-3 py-1.5 text-xs font-medium"
          >
            Sign Out
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="badge-emerald mb-4 rounded-2xl border px-4 py-3 text-sm font-medium">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="badge-red mb-4 rounded-2xl border px-4 py-3 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {!overview ? (
        <p className="text-theme-muted py-12 text-center text-sm">
          Loading admin portal...
        </p>
      ) : !overview.event || editingEvent ? (
        <form
          onSubmit={handleSaveEvent}
          className="festive-card mx-auto max-w-xl space-y-4 rounded-3xl border p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-theme-primary text-lg font-bold">
                {overview.event
                  ? "Edit Event Details"
                  : "Step 1: Create Your Christmas Event"}
              </h2>
              <p className="text-theme-secondary text-xs">
                Set the event name, start/end dates, and your office locations.
              </p>
            </div>
            {overview.event && (
              <button
                type="button"
                onClick={() => setEditingEvent(false)}
                className="theme-pill rounded-xl px-3 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
            )}
          </div>
          <div>
            <label className="text-theme-secondary mb-1 block text-xs font-medium">
              Event Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="theme-input w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-theme-secondary mb-1 block text-xs font-medium">
                Start Date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="theme-input w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-theme-secondary mb-1 block text-xs font-medium">
                End Date (Reveal)
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="theme-input w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-theme-secondary block text-xs font-medium">
                Office Locations ({locationInputs.length})
              </label>
              <button
                type="button"
                onClick={() => setLocationInputs((prev) => [...prev, ""])}
                className="badge-emerald rounded-lg border px-2.5 py-1 text-xs font-semibold"
              >
                + Add Location
              </button>
            </div>
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {locationInputs.map((loc, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={loc}
                    onChange={(e) =>
                      setLocationInputs((prev) =>
                        prev.map((item, i) =>
                          i === idx ? e.target.value : item
                        )
                      )
                    }
                    placeholder={`Location ${idx + 1}`}
                    className="theme-input flex-1 rounded-xl border px-3 py-2 text-sm"
                  />
                  {locationInputs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setLocationInputs((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="theme-pill rounded-xl border border-[var(--subcard-border)] px-3 py-2 text-xs font-medium"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            {overview.event ? "Update Event" : "Create Event & Continue →"}
          </button>
        </form>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Event Summary, Collapsible Offices & Draw Phase */}
          <div className="space-y-5 lg:col-span-4">
            <div className="festive-card rounded-3xl border p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-theme-primary text-lg font-bold">
                    🎄 {overview.event.title}
                  </h2>
                  <p className="text-theme-muted mt-0.5 text-xs">
                    {overview.event.startDate} → {overview.event.endDate}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTitle(overview.event!.title);
                      setStartDate(overview.event!.startDate);
                      setEndDate(overview.event!.endDate);
                      setLocationInputs(
                        overview.event!.locations.length > 0
                          ? [...overview.event!.locations]
                          : [""]
                      );
                      setEditingEvent(true);
                    }}
                    className="theme-pill rounded-xl border border-[var(--subcard-border)] px-3 py-1.5 text-xs font-medium"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteEventOpen(true)}
                    aria-label="Delete event"
                    title="Delete event"
                    className="badge-red rounded-xl border p-1.5 transition hover:opacity-85"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 border-t border-[var(--subcard-border)] pt-3">
                <button
                  type="button"
                  onClick={() => setOfficesOpen((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <span className="text-theme-secondary text-xs font-semibold">
                    Offices ({locations.length})
                  </span>
                  {officesOpen ? (
                    <ChevronUp className="text-theme-muted h-4 w-4" />
                  ) : (
                    <ChevronDown className="text-theme-muted h-4 w-4" />
                  )}
                </button>

                {officesOpen && (
                  <div className="mt-2.5 max-h-52 space-y-1.5 overflow-y-auto pr-1">
                    {locations.map((loc, idx) => (
                      <div
                        key={loc}
                        className="festive-subcard flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs"
                      >
                        <span className="text-theme-primary truncate font-medium">
                          {loc}
                        </span>
                        <span className="badge-red rounded-full border px-2 py-0.5 font-bold">
                          {overview.stats.locationCounts[idx] ?? 0}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Collapsible Draw & Event Phase */}
            <div className="festive-card rounded-3xl border p-5 shadow-sm">
              <button
                type="button"
                onClick={() => setDrawOpen((v) => !v)}
                className="flex w-full items-center justify-between text-left"
              >
                <h3 className="text-theme-primary text-sm font-bold">
                  Draw &amp; Event Phase
                </h3>
                {drawOpen ? (
                  <ChevronUp className="text-theme-muted h-4 w-4" />
                ) : (
                  <ChevronDown className="text-theme-muted h-4 w-4" />
                )}
              </button>

              {drawOpen && (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-2.5 text-center">
                    <div className="festive-subcard rounded-2xl border p-3">
                      <p className="text-xl font-bold text-red-400">
                        {overview.stats.totalMembers}
                      </p>
                      <p className="text-theme-muted text-[11px]">Added</p>
                    </div>
                    <div className="festive-subcard rounded-2xl border p-3">
                      <p className="text-xl font-bold text-emerald-400">
                        {overview.stats.onboardedCount} /{" "}
                        {overview.stats.totalMembers}
                      </p>
                      <p className="text-theme-muted text-[11px]">Onboarded</p>
                    </div>
                  </div>

                  {!overview.event.drawCompleted ? (
                    <button
                      type="button"
                      disabled={overview.stats.totalMembers < 2}
                      onClick={() => setConfirmDrawOpen(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 py-3 text-sm font-semibold text-white shadow hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      Run One-Time Blind Draw ({overview.stats.totalMembers})
                    </button>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="badge-emerald rounded-xl border px-3 py-2 text-center text-xs font-semibold">
                        ✓ One-Time Blind Draw Completed
                      </div>
                      <button
                        type="button"
                        disabled={overview.event.revealUnlocked}
                        onClick={() => void handleUnlockReveal(false)}
                        className="w-full rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {overview.event.revealUnlocked
                          ? "Party-Day Reveal Unlocked 🎉"
                          : "End Event & Unlock Reveal Board"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Task Jar Controls (Karaoke / Group Dare Jar) */}
              {overview.event && overview.event.drawCompleted && jarStatus && (
                <div className="mt-5 border-t border-[var(--subcard-border)] pt-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-theme-primary text-sm font-bold">
                      🏺 Task Jar
                    </h3>
                    <span className="badge-amber rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase">
                      {jarStatus.jarStatus}
                    </span>
                  </div>

                  <p className="text-theme-muted mb-3 text-xs">
                    Slips in jar: <strong>{jarStatus.totalSlips}</strong> (
                    {jarStatus.contributorsCount} players) · Picked:{" "}
                    <strong>{jarStatus.pickedSlips}</strong>
                  </p>

                  {(jarStatus.jarStatus === "idle" ||
                    jarStatus.jarStatus === "closed") && (
                    <div className="space-y-2">
                      <label className="text-theme-muted block text-[11px] font-medium">
                        Auto-close timer (optional)
                      </label>
                      <select
                        value={jarDuration}
                        onChange={(e) => setJarDuration(e.target.value)}
                        className="theme-input w-full rounded-xl border px-3 py-2 text-xs"
                      >
                        <option value="5">5 minutes</option>
                        <option value="10">10 minutes</option>
                        <option value="15">15 minutes</option>
                        <option value="30">30 minutes</option>
                        <option value="0">Manual close only (no timer)</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleOpenJar()}
                        className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-emerald-800"
                      >
                        {jarStatus.jarStatus === "closed"
                          ? "Re-open Task Jar 🏺"
                          : "Open Task Jar & Notify All 🏺"}
                      </button>
                    </div>
                  )}

                  {jarStatus.jarStatus === "open" && (
                    <div className="space-y-2">
                      {jarStatus.jarClosesAt && (
                        <p className="text-theme-muted text-[11px]">
                          Auto-closes at{" "}
                          {new Date(jarStatus.jarClosesAt).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" }
                          )}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCloseJar()}
                        className="w-full rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-red-800"
                      >
                        Close Jar & Start Picking 🎲
                      </button>
                    </div>
                  )}

                  {jarStatus.jarStatus === "picking" && (
                    <div className="space-y-2">
                      <p className="text-theme-muted text-[11px]">
                        Players are picking 2 random tasks ({jarStatus.remainingSlips}{" "}
                        slips left).
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleEndJar()}
                        className="theme-pill w-full rounded-xl border border-[var(--subcard-border)] px-4 py-2 text-xs font-semibold"
                      >
                        End Picking Phase
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Collapsible Roster Management */}
          <div className="festive-card rounded-3xl border p-5 shadow-sm lg:col-span-8">
            <button
              type="button"
              onClick={() => setRosterOpen((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <h2 className="text-theme-primary text-base font-bold">
                Participants ({overview.stats.totalMembers})
              </h2>
              {rosterOpen ? (
                <ChevronUp className="text-theme-muted h-4 w-4" />
              ) : (
                <ChevronDown className="text-theme-muted h-4 w-4" />
              )}
            </button>

            {rosterOpen && (
              <div className="mt-4 space-y-4">
                {!overview.event.drawCompleted && (
                  <form
                    onSubmit={handleAddMember}
                    className="flex flex-col gap-2.5 sm:flex-row"
                  >
                    <input
                      type="text"
                      required
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      placeholder="Member full name"
                      className="theme-input h-10 flex-1 rounded-xl border px-3.5 text-sm"
                    />
                    <select
                      value={locationIndex}
                      onChange={(e) => setLocationIndex(Number(e.target.value))}
                      className="theme-input h-10 rounded-xl border px-3 text-sm"
                    >
                      {locations.map((loc, idx) => (
                        <option key={loc} value={idx}>
                          {loc}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800"
                    >
                      <UserPlus className="h-4 w-4" />
                      Add Member
                    </button>
                  </form>
                )}

                {lastIssued && (
                  <div className="badge-emerald flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4">
                    <div className="text-xs">
                      <p className="font-bold">
                        Invite Ready for {lastIssued.name} (shown once!)
                      </p>
                      <p className="mt-0.5 font-mono">
                        Link: {window.location.origin}/join/
                        {lastIssued.inviteToken}
                      </p>
                      <p className="font-mono">Backup PIN: {lastIssued.pin}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyInviteDetails(lastIssued)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy Invite &amp; PIN
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Scalable Search + Office + Status Filters (works cleanly for 10 offices & 100+ users) */}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="text-theme-muted pointer-events-none absolute left-3 top-2.5 h-4 w-4" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setVisibleLimit(PAGE_SIZE);
                      }}
                      placeholder="Search participant..."
                      className="theme-input h-9 w-full rounded-xl border pl-9 pr-3 text-xs"
                    />
                  </div>
                  <select
                    value={rosterFilter === "all" ? "all" : String(rosterFilter)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRosterFilter(val === "all" ? "all" : Number(val));
                      setVisibleLimit(PAGE_SIZE);
                    }}
                    className="theme-input h-9 rounded-xl border px-3 text-xs"
                  >
                    <option value="all">
                      All Offices ({locations.length})
                    </option>
                    {locations.map((loc, idx) => (
                      <option key={loc} value={idx}>
                        {loc} ({overview.stats.locationCounts[idx] ?? 0})
                      </option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(
                        e.target.value as "all" | "onboarded" | "pending"
                      );
                      setVisibleLimit(PAGE_SIZE);
                    }}
                    className="theme-input h-9 rounded-xl border px-3 text-xs"
                  >
                    <option value="all">All Status</option>
                    <option value="onboarded">Onboarded</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {visibleMembers.map((m) => (
                    <div
                      key={m._id}
                      className="festive-subcard flex items-center justify-between gap-2 rounded-2xl border p-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-theme-primary truncate text-sm font-semibold">
                            {m.name}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                              m.onboarded
                                ? "badge-emerald"
                                : "theme-pill border-[var(--subcard-border)]"
                            }`}
                          >
                            {m.onboarded ? "Onboarded" : "Pending"}
                          </span>
                        </div>
                        <LocationBadge
                          locationIndex={m.locationIndex}
                          locations={locations}
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleResetInvite(m._id, m.name)}
                          title="Reset Invite / PIN"
                          className="theme-pill inline-flex items-center gap-1 rounded-xl border border-[var(--subcard-border)] px-2.5 py-1.5 text-xs font-medium"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Reset
                        </button>
                        {!overview.event.drawCompleted && (
                          <button
                            type="button"
                            onClick={() =>
                              setMemberToDelete({ _id: m._id, name: m.name })
                            }
                            aria-label={`Remove ${m.name}`}
                            title={`Remove ${m.name}`}
                            className="badge-red rounded-xl border p-1.5 transition hover:opacity-85"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {filteredMembers.length > visibleLimit && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((v) => v + PAGE_SIZE)}
                      className="theme-pill rounded-xl border border-[var(--subcard-border)] px-4 py-2 text-xs font-semibold"
                    >
                      Show More ({filteredMembers.length - visibleLimit}{" "}
                      remaining)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmDrawOpen}
        title="Run One-Time Blind Draw?"
        message="Pairings will be locked permanently and hidden from everyone (including Admin) until the Event End Date."
        confirmLabel="Run Blind Draw"
        onConfirm={() => void executeRunDraw()}
        onCancel={() => setConfirmDrawOpen(false)}
      />

      <ConfirmModal
        open={confirmEarlyRevealOpen}
        title="End Event Early & Unlock Reveal?"
        message={`The scheduled Event End Date (${overview?.event?.endDate ?? ""}) hasn't arrived yet. Do you want to end the event early and unlock the Reveal Board for everyone now?`}
        confirmLabel="Unlock Reveal Now"
        onConfirm={() => void handleUnlockReveal(true)}
        onCancel={() => setConfirmEarlyRevealOpen(false)}
      />

      <ConfirmModal
        open={memberToDelete !== null}
        title={`Remove ${memberToDelete?.name ?? "Member"}?`}
        message={`This will remove ${memberToDelete?.name ?? "this member"} from the event before the draw. Any active session or push alert for them will be cleared.`}
        confirmLabel="Remove Member"
        onConfirm={() => {
          const target = memberToDelete;
          setMemberToDelete(null);
          if (!adminToken || !target) return;
          setErrorMsg(null);
          setStatusMsg(null);
          void deleteMember({ sessionToken: adminToken, memberId: target._id })
            .then(() => {
              setLastIssued((prev) =>
                prev?.name === target.name ? null : prev
              );
              setStatusMsg(`${target.name} removed from the event.`);
            })
            .catch((err) =>
              setErrorMsg(formatErrorMessage(err, "Failed to remove member"))
            );
        }}
        onCancel={() => setMemberToDelete(null)}
      />

      <ConfirmModal
        open={confirmDeleteEventOpen}
        title="Delete This Event?"
        message="This will permanently delete the event along with all members, pairings, and tasks. Moment photos will be archived (soft-deleted) so they can be recovered later."
        confirmLabel="Delete Event"
        onConfirm={() => {
          setConfirmDeleteEventOpen(false);
          setErrorMsg(null);
          setStatusMsg(null);
          if (!adminToken) return;
          void deleteEvent({ sessionToken: adminToken })
            .then(() => {
              setLastIssued(null);
              setEditingEvent(false);
              setStatusMsg("Event deleted. You can create a new event now.");
            })
            .catch((err) =>
              setErrorMsg(formatErrorMessage(err, "Failed to delete event"))
            );
        }}
        onCancel={() => setConfirmDeleteEventOpen(false)}
      />
    </div>
  );
}
