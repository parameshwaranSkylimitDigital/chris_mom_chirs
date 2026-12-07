export function todayIsoDay(): string {
  return new Date().toISOString().slice(0, 10);
}

export function shiftIsoDay(dayKey: string, deltaDays: number): string {
  const date = new Date(`${dayKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return date.toISOString().slice(0, 10);
}

export function formatFriendlyDay(dayKey: string): string {
  const today = todayIsoDay();
  if (dayKey === today) return "Today";
  if (dayKey === shiftIsoDay(today, -1)) return "Yesterday";
  const date = new Date(`${dayKey}T00:00:00Z`);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateRange(start: string, end: string): string {
  return `${formatFriendlyDay(start)} – ${formatFriendlyDay(end)}`;
}

export function formatRelativeTime(timestampMs: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - timestampMs) / 60000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}
