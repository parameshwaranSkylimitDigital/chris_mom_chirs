import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  BellOff,
  Calendar,
  Camera,
  CheckSquare,
  Download,
  Gift,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Moon,
  PartyPopper,
  Share,
  Sun,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import {
  clearMemberSessionToken,
  getMemberSessionToken,
} from "../lib/session";
import { useTheme } from "../lib/theme";
import { usePwaInstall } from "../lib/pwaInstall";
import {
  getExistingPushSubscription,
  isPushSupported,
  subscribeToPush,
  unsubscribeFromPush,
} from "../lib/pushNotifications";
import {
  isJingleSoundEnabled,
  playSantaJingle,
  setJingleSoundEnabled,
} from "../lib/jingleSound";
import { formatDateRange } from "../lib/dates";
import { LocationBadge } from "../components/LocationBadge";
import { HollyDoodle } from "../components/ChristmasVectors";
import {
  SecretChildTab,
  type OneTimeReveal,
} from "../components/SecretChildTab";
import { IncomingTasksTab } from "../components/IncomingTasksTab";
import { DailyBoardTab } from "../components/DailyBoardTab";
import { MomentsTab } from "../components/MomentsTab";
import { RevealTab } from "../components/RevealTab";

const ChristmasScene3D = lazy(() =>
  import("../components/ChristmasScene3D").then((m) => ({
    default: m.ChristmasScene3D,
  }))
);

type TabId = "child" | "inbox" | "board" | "moments" | "reveal" | "profile";

function daysUntil(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00`).getTime();
  const now = new Date();
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  return Math.max(0, Math.ceil((target - today) / (1000 * 60 * 60 * 24)));
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [sessionToken] = useState<string | null>(() =>
    getMemberSessionToken()
  );
  const [tab, setTab] = useState<TabId>(() =>
    typeof window !== "undefined" && window.innerWidth < 1024
      ? "moments"
      : "board"
  );
  const [showGuide, setShowGuide] = useState(false);
  const [showIosInstallTip, setShowIosInstallTip] = useState(false);
  const { canPrompt, isIos, isStandalone, triggerInstall } = usePwaInstall();
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(isJingleSoundEnabled);
  const prevAlertCountRef = useRef<number | null>(null);
  const [oneTimeReveal, setOneTimeReveal] = useState<OneTimeReveal | null>(
    null
  );
  const logout = useMutation(api.auth.logout);
  const vapidPublicKey = useQuery(api.push.getVapidPublicKey);
  const savePushSubscription = useMutation(api.push.saveSubscription);
  const removePushSubscription = useMutation(api.push.removeSubscription);

  useEffect(() => {
    void getExistingPushSubscription().then((sub) => {
      setPushEnabled(Boolean(sub));
    });
  }, []);

  // Play Santa jingle when a push notification arrives while the app is open
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    function onSwMessage(event: MessageEvent) {
      if (event.data?.type === "CHRIS_MOM_PUSH" && isJingleSoundEnabled()) {
        playSantaJingle();
      }
    }
    navigator.serviceWorker.addEventListener("message", onSwMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", onSwMessage);
  }, []);

  async function handleTogglePush() {
    if (!sessionToken || !vapidPublicKey) return;
    setPushError(null);
    setPushBusy(true);
    try {
      if (pushEnabled) {
        const endpoint = await unsubscribeFromPush();
        if (endpoint) {
          await removePushSubscription({ sessionToken, endpoint });
        }
        setPushEnabled(false);
      } else {
        const sub = await subscribeToPush(vapidPublicKey);
        await savePushSubscription({
          sessionToken,
          endpoint: sub.endpoint,
          p256dh: sub.p256dh,
          auth: sub.auth,
        });
        setPushEnabled(true);
      }
    } catch (err) {
      setPushError(
        err instanceof Error ? err.message : "Could not update alerts"
      );
    } finally {
      setPushBusy(false);
    }
  }

  useEffect(() => {
    if (!sessionToken) {
      navigate("/", { replace: true });
    }
  }, [sessionToken, navigate]);

  const data = useQuery(
    api.match.getMyDashboard,
    sessionToken ? { sessionToken } : "skip"
  );

  useEffect(() => {
    if (sessionToken && data === null) {
      clearMemberSessionToken();
      navigate("/", { replace: true });
    }
  }, [sessionToken, data, navigate]);

  // Play Santa jingle when new incoming tasks or child proof reviews arrive live
  useEffect(() => {
    if (!data) return;
    const incomingPending = data.myIncomingTasks.filter(
      (t) => t.status === "pending"
    ).length;
    const childInReview = data.myChildTasks.filter(
      (t) => t.status === "in_review"
    ).length;
    const total = incomingPending + childInReview;

    if (prevAlertCountRef.current !== null && total > prevAlertCountRef.current) {
      if (soundEnabled) {
        playSantaJingle();
      }
    }
    prevAlertCountRef.current = total;
  }, [data, soundEnabled]);

  async function handleLogout() {
    if (sessionToken) {
      await logout({ sessionToken });
    }
    clearMemberSessionToken();
    navigate("/");
  }

  if (!sessionToken || data === null) return null;

  if (data === undefined) {
    return (
      <div className="text-theme-muted relative z-10 flex min-h-[calc(100dvh-5.5rem)] items-center justify-center text-sm">
        Loading your Christmas workshop... 🎄
      </div>
    );
  }

  const pendingCount = data.myIncomingTasks.filter(
    (t) => t.status === "pending"
  ).length;

  const tabs: Array<{
    id: TabId;
    label: string;
    icon: typeof Gift;
    badge?: number;
    mobileOnly?: boolean;
  }> = [
      { id: "board", label: "Daily Board", icon: LayoutGrid },
      { id: "child", label: "My Child", icon: Gift },
      { id: "moments", label: "Moments", icon: Camera, mobileOnly: true },
      {
        id: "inbox",
        label: "For Me",
        icon: CheckSquare,
        badge: pendingCount > 0 ? pendingCount : undefined,
      },
    ];

  if (data.event.phase === "ended") {
    tabs.push({ id: "reveal", label: "Reveal", icon: PartyPopper });
  }
  tabs.push({ id: "profile", label: "Profile", icon: User, mobileOnly: true });

  // On desktop (lg+), Moments lives in the right-side Bento Grid
  const activeTab: TabId = tab;

  return (
    <div className="relative z-10 w-full overflow-x-hidden px-1.5 pt-1 pb-20 sm:px-6 lg:h-[calc(100dvh-1.75rem)] lg:overflow-hidden lg:py-4">
      <div className="grid gap-3 lg:h-full lg:grid-cols-12 lg:items-stretch lg:gap-5">
        {/* Left Sidebar: Hidden on mobile (moved to Profile bottom tab), Fixed Card on desktop */}
        <aside
          className={`thin-scroll lg:col-span-2 lg:block lg:h-full lg:overflow-y-auto ${
            activeTab === "profile" ? "block" : "hidden"
          }`}
        >
          <div className="festive-card overflow-hidden rounded-3xl border shadow-lg">
            <div className="candy-stripe h-1.5 w-full" />
            <div className="p-4 lg:p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="festive-subcard rounded-xl border p-1">
                    <HollyDoodle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-theme-primary truncate text-sm font-bold">
                      {data.me.name}
                    </h1>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="theme-pill shrink-0 rounded-lg border border-[var(--subcard-border)] p-1.5 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2">
                <LocationBadge
                  locationIndex={data.me.locationIndex}
                  locations={data.event.locations}
                />
              </div>

              {/* Codename & Elf Credits stacked one below the other */}
              <div className="mt-3 space-y-2 text-xs">
                <div className="festive-subcard rounded-2xl border px-3 py-2">
                  <p className="text-theme-muted text-[10px]">Codename</p>
                  <p className="truncate font-semibold text-emerald-400">
                    {data.me.ownCodename}
                  </p>
                </div>
                <div className="festive-subcard rounded-2xl border px-3 py-2">
                  <p className="text-theme-muted text-[10px]">Elf Credits</p>
                  <p className="font-semibold text-red-400">
                    {data.me.creditsRemaining} / 5
                  </p>
                </div>
              </div>

              <div className="text-theme-muted mt-3 space-y-1.5 border-t border-[var(--subcard-border)] pt-2.5 text-[11px]">
                <p className="flex items-center gap-1">
                  <Calendar className="h-3 w-3 shrink-0 text-red-500" />
                  <span className="truncate">
                    {formatDateRange(
                      data.event.startDate,
                      data.event.endDate
                    )}
                  </span>
                </p>
                <span className="badge-amber inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold">
                  {data.event.phase === "ended"
                    ? "Reveal Day! 🎉"
                    : `${daysUntil(data.event.endDate)}d left`}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className="text-theme-muted inline-flex items-center gap-1 text-[11px] hover:text-amber-400"
                >
                  <HelpCircle className="h-3 w-3" />
                  <span className="underline">How it works</span>
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle Christmas theme"
                  className="theme-pill inline-flex items-center gap-1 rounded-lg border border-[var(--subcard-border)] px-2 py-1 text-[11px] font-medium"
                >
                  {theme === "midnight" ? (
                    <>
                      <Sun className="h-3 w-3 text-amber-400" />
                      Light
                    </>
                  ) : (
                    <>
                      <Moon className="h-3 w-3 text-indigo-600" />
                      Dark
                    </>
                  )}
                </button>
              </div>

              {showGuide && (
                <div className="festive-subcard mt-2 rounded-2xl border p-2.5 text-[11px]">
                  <p className="text-theme-secondary">
                    • <strong>Codename:</strong> Your private alias—never
                    shown to your Secret Mom.
                  </p>
                  <p className="text-theme-secondary mt-1">
                    • <strong>5 Elf Credits:</strong> Use 1/day on Daily Board
                    to send anonymous tasks.
                  </p>
                </div>
              )}

              <div className="mt-3 space-y-2 border-t border-[var(--subcard-border)] pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    setJingleSoundEnabled(next);
                    if (next) {
                      playSantaJingle();
                    }
                  }}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    soundEnabled
                      ? "badge-amber"
                      : "theme-pill border-[var(--subcard-border)]"
                  }`}
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      Santa Jingle: On
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      Santa Jingle: Off
                    </>
                  )}
                </button>

                {isPushSupported() && vapidPublicKey && (
                  <div>
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={() => void handleTogglePush()}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                        pushEnabled
                          ? "badge-emerald"
                          : "theme-pill border-[var(--subcard-border)]"
                      }`}
                    >
                      {pushEnabled ? (
                        <>
                          <Bell className="h-3.5 w-3.5" />
                          Alerts: On
                        </>
                      ) : (
                        <>
                          <BellOff className="h-3.5 w-3.5" />
                          {pushBusy ? "Enabling..." : "Enable Alerts"}
                        </>
                      )}
                    </button>
                    {pushError && (
                      <p className="mt-1 text-center text-[10px] text-red-400">
                        {pushError}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {!isStandalone && (canPrompt || isIos) && (
                <div className="mt-3 border-t border-[var(--subcard-border)] pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (canPrompt) {
                        void triggerInstall();
                      } else {
                        setShowIosInstallTip((v) => !v);
                      }
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-700 px-3 py-2 text-xs font-semibold text-white shadow hover:bg-red-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Install App
                  </button>
                  {showIosInstallTip && !canPrompt && (
                    <p className="text-theme-muted mt-1.5 flex items-center justify-center gap-1 text-[11px]">
                      Tap <Share className="inline h-3 w-3" /> then{" "}
                      <strong>Add to Home Screen</strong>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="festive-card mt-3 overflow-hidden rounded-3xl border p-2 shadow-lg">
            <Suspense
              fallback={
                <div className="text-theme-muted flex h-44 items-center justify-center text-xs">
                  Loading 3D tree... 🎄
                </div>
              }
            >
              <ChristmasScene3D heightClass="h-44" />
            </Suspense>
            <p className="text-theme-muted pb-1 text-center text-[10px]">
              Drag to spin · Tap to twirl 🎄
            </p>
          </div>
        </aside>

        {/* Center Main Workspace: Fixed Top Tabs (Desktop) + Scrollable Body */}
        <main className="flex flex-col gap-4 lg:col-span-6 lg:h-full lg:min-h-0 lg:overflow-hidden">
          <nav className="festive-card hidden shrink-0 flex-wrap gap-1.5 rounded-2xl border p-2 shadow-sm lg:flex">
            {tabs.map(({ id, label, icon: Icon, badge, mobileOnly }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${mobileOnly ? "lg:hidden" : ""
                    } ${active
                      ? "bg-gradient-to-r from-red-700 to-red-600 text-white shadow-sm"
                      : "theme-pill border border-[var(--subcard-border)]"
                    }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  {badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active
                          ? "bg-white text-red-700"
                          : "bg-red-600 text-white"
                        }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="thin-scroll lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
            {activeTab === "child" && (
              <SecretChildTab
                sessionToken={sessionToken}
                myId={data.me._id}
                locations={data.event.locations}
                creditsRemaining={data.me.creditsRemaining}
                eventPhase={data.event.phase}
                lobby={data.lobby}
                myMatch={data.myMatch}
                myChildTasks={data.myChildTasks}
                oneTimeReveal={oneTimeReveal}
                setOneTimeReveal={setOneTimeReveal}
              />
            )}

            {activeTab === "inbox" && (
              <IncomingTasksTab
                sessionToken={sessionToken}
                tasks={data.myIncomingTasks}
              />
            )}

            {activeTab === "board" && (
              <DailyBoardTab
                sessionToken={sessionToken}
                myId={data.me._id}
                locations={data.event.locations}
              />
            )}

            {activeTab === "moments" && (
              <div className="lg:hidden">
                <MomentsTab
                  sessionToken={sessionToken}
                  locations={data.event.locations}
                />
              </div>
            )}

            {activeTab === "reveal" && data.event.phase === "ended" && (
              <RevealTab
                sessionToken={sessionToken}
                myId={data.me._id}
                myName={data.me.name}
                locations={data.event.locations}
                guessedMomId={data.me.guessedMomId}
                revealUnlocked={data.event.revealUnlocked}
              />
            )}
          </div>
        </main>

        {/* Right Side: Fixed Header + Internally Scrollable Moments Bento Grid */}
        <section className="hidden lg:col-span-4 lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:overflow-hidden">
          <div className="festive-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border p-4 shadow-sm">
            <h2 className="text-theme-primary mb-3 shrink-0 text-sm font-bold">
              📸 Christmas Moments
            </h2>
            <MomentsTab
              sessionToken={sessionToken}
              locations={data.event.locations}
              bento
            />
          </div>
        </section>
      </div>

      {/* Floating Instagram-style Icon-Only Bottom Toolbar on Mobile */}
      <nav
        aria-label="Mobile navigation"
        className="festive-card fixed bottom-3 left-4 right-4 z-30 mx-auto flex h-12 max-w-sm items-center justify-around rounded-full border px-1.5 shadow-2xl backdrop-blur-md lg:hidden"
      >
        {tabs.map(({ id, label, icon: Icon, badge }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-label={label}
              title={label}
              className={`relative flex h-9 flex-1 items-center justify-center rounded-full transition active:scale-95 ${active
                  ? "bg-red-500/15 text-red-400"
                  : "text-theme-muted hover:text-theme-primary"
                }`}
            >
              <Icon className={`h-5 w-5 ${active ? "scale-110" : ""}`} />
              {badge !== undefined && (
                <span className="absolute right-1/4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
