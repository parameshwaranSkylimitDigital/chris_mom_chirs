import { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { usePwaInstall } from "../lib/pwaInstall";

const DISMISSED_KEY = "chris_mom_pwa_dismissed";

export function InstallPrompt() {
  const { canPrompt, isIos, isStandalone, triggerInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState<boolean>(
    () => localStorage.getItem(DISMISSED_KEY) === "1"
  );

  function handleDismiss() {
    localStorage.setItem(DISMISSED_KEY, "1");
    setDismissed(true);
  }

  if (dismissed || isStandalone || (!canPrompt && !isIos)) {
    return null;
  }

  return (
    <div className="festive-card fixed bottom-20 left-3 right-3 z-40 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs shadow-xl sm:left-4 sm:right-auto sm:max-w-xs lg:bottom-4">
      <div className="flex-1">
        <p className="text-theme-primary font-bold">
          📲 Install Chris Mom App
        </p>
        {canPrompt ? (
          <p className="text-theme-muted mt-0.5 text-[11px]">
            Add to your desktop or home screen for quick daily check-ins.
          </p>
        ) : (
          <p className="text-theme-muted mt-0.5 flex items-center gap-1 text-[11px]">
            Tap <Share className="inline h-3 w-3" /> then{" "}
            <strong>Add to Home Screen</strong>.
          </p>
        )}
      </div>

      {canPrompt && (
        <button
          type="button"
          onClick={() => void triggerInstall()}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
        >
          <Download className="h-3.5 w-3.5" />
          Install
        </button>
      )}

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss install prompt"
        className="text-theme-muted hover:text-theme-primary p-1"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
