import { useEffect, useState } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let cachedPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    cachedPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener("appinstalled", () => {
    cachedPrompt = null;
    notifyListeners();
  });
}

export function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

export function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
}

export function usePwaInstall() {
  const [, setTick] = useState(0);
  const [standalone, setStandalone] = useState(isStandaloneMode);

  useEffect(() => {
    const update = () => {
      setStandalone(isStandaloneMode());
      setTick((t) => t + 1);
    };
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  async function triggerInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
    if (!cachedPrompt) return "unavailable";
    await cachedPrompt.prompt();
    const choice = await cachedPrompt.userChoice;
    if (choice.outcome === "accepted") {
      cachedPrompt = null;
      notifyListeners();
    }
    return choice.outcome;
  }

  return {
    canPrompt: Boolean(cachedPrompt),
    isIos: isIosSafari(),
    isStandalone: standalone,
    triggerInstall,
  };
}
