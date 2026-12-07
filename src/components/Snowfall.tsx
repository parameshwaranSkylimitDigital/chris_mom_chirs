const FLAKES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.7) % 100}%`,
  duration: `${8 + (i % 6) * 2}s`,
  delay: `${(i % 5) * -1.8}s`,
  size: i % 3 === 0 ? "text-base" : "text-xs",
}));

export function Snowfall() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {FLAKES.map((flake) => (
        <span
          key={flake.id}
          className={`animate-snowfall absolute -top-6 text-red-200/70 ${flake.size}`}
          style={{
            left: flake.left,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
