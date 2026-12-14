import { useState } from "react";

export type ReactionKey = "tree" | "santa" | "gift" | "laugh" | "heart" | "fire";

export interface ReactionsCount {
  tree: number;
  santa: number;
  gift: number;
  laugh: number;
  heart: number;
  fire?: number;
}

const REACTION_ITEMS: Array<{ key: ReactionKey; emoji: string; label: string }> =
  [
    { key: "tree", emoji: "🎄", label: "Christmas Tree" },
    { key: "santa", emoji: "🎅", label: "Santa" },
    { key: "gift", emoji: "🎁", label: "Gift" },
    { key: "laugh", emoji: "😂", label: "Laugh" },
    { key: "heart", emoji: "❤️", label: "Love" },
    { key: "fire", emoji: "🔥", label: "Fire" },
  ];

interface ReactionBarProps {
  reactions: ReactionsCount;
  myReactions?: ReactionKey[];
  onReact: (key: ReactionKey) => void;
  compact?: boolean;
}

export function ReactionBar({
  reactions,
  myReactions = [],
  onReact,
  compact = false,
}: ReactionBarProps) {
  const [poppedKey, setPoppedKey] = useState<ReactionKey | null>(null);

  function handleClick(key: ReactionKey) {
    if (!myReactions.includes(key)) {
      setPoppedKey(key);
      window.setTimeout(() => {
        setPoppedKey((prev) => (prev === key ? null : prev));
      }, 550);
    }
    onReact(key);
  }

  return (
    <div className={compact ? "flex items-center gap-3" : "flex flex-wrap gap-1.5"}>
      {REACTION_ITEMS.map(({ key, emoji, label }) => {
        const active = myReactions.includes(key);
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            aria-label={`React with ${label}`}
            onClick={() => handleClick(key)}
            className={
              compact
                ? `relative inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs transition active:scale-95 ${
                    active
                      ? "bg-amber-500/15 font-semibold text-amber-400"
                      : "opacity-75 hover:opacity-100"
                  }`
                : `relative inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition active:scale-95 ${
                    active
                      ? "badge-amber"
                      : "theme-pill border-[var(--subcard-border)]"
                  }`
            }
          >
            {poppedKey === key && (
              <span
                aria-hidden="true"
                className="animate-sparkle-pop pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 text-xs text-amber-400"
              >
                ✨
              </span>
            )}
            <span>{emoji}</span>
            {(reactions[key] ?? 0) > 0 && (
              <span className="tabular-nums opacity-90">
                {reactions[key] ?? 0}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
