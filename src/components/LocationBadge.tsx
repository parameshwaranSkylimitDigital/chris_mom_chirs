const LOCATION_CLASSES = ["badge-red", "badge-emerald", "badge-amber"];

interface LocationBadgeProps {
  locationIndex: number;
  locations: string[];
}

export function LocationBadge({ locationIndex, locations }: LocationBadgeProps) {
  const label = locations[locationIndex] ?? `Location ${locationIndex + 1}`;
  const badgeClass =
    LOCATION_CLASSES[locationIndex % LOCATION_CLASSES.length] ??
    LOCATION_CLASSES[0];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}
    >
      <span aria-hidden="true">🎄</span>
      {label}
    </span>
  );
}
