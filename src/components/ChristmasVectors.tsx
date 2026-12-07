export function FairyLightsGarland() {
  const bulbs = [
    { x: 55, color: "#fb7185", mid: "#e11d48", glow: "rgba(244,63,94,0.65)", delay: "0s" },
    { x: 140, color: "#fde047", mid: "#eab308", glow: "rgba(250,204,21,0.7)", delay: "0.45s" },
    { x: 225, color: "#4ade80", mid: "#16a34a", glow: "rgba(74,222,128,0.65)", delay: "0.9s" },
    { x: 310, color: "#38bdf8", mid: "#0284c7", glow: "rgba(56,189,248,0.7)", delay: "1.35s" },
    { x: 395, color: "#fb7185", mid: "#e11d48", glow: "rgba(244,63,94,0.65)", delay: "0.25s" },
    { x: 480, color: "#fde047", mid: "#eab308", glow: "rgba(250,204,21,0.7)", delay: "0.7s" },
    { x: 565, color: "#4ade80", mid: "#16a34a", glow: "rgba(74,222,128,0.65)", delay: "1.15s" },
    { x: 650, color: "#38bdf8", mid: "#0284c7", glow: "rgba(56,189,248,0.7)", delay: "0.3s" },
    { x: 735, color: "#fb7185", mid: "#e11d48", glow: "rgba(244,63,94,0.65)", delay: "0.75s" },
    { x: 820, color: "#fde047", mid: "#eab308", glow: "rgba(250,204,21,0.7)", delay: "1.2s" },
    { x: 905, color: "#4ade80", mid: "#16a34a", glow: "rgba(74,222,128,0.65)", delay: "0.5s" },
    { x: 970, color: "#38bdf8", mid: "#0284c7", glow: "rgba(56,189,248,0.7)", delay: "1.0s" },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 1000 68"
        preserveAspectRatio="none"
        className="h-14 w-full"
      >
        <defs>
          <filter id="bulb-halo" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <path
          d="M0,12 Q125,36 250,14 T500,14 T750,14 T1000,12"
          fill="none"
          stroke="#14532d"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {bulbs.map((b, i) => (
          <g key={i} transform={`translate(${b.x}, ${i % 2 === 0 ? 22 : 18})`}>
            {/* Socket */}
            <rect x="-3.5" y="-5" width="7" height="6" rx="1.5" fill="#1e293b" />
            <rect x="-2.5" y="-1" width="5" height="3" rx="1" fill="#475569" />
            {/* Soft ambient halo */}
            <ellipse
              cx="0"
              cy="12"
              rx="14"
              ry="16"
              fill={b.glow}
              filter="url(#bulb-halo)"
              className="animate-twinkle"
              style={{ animationDelay: b.delay }}
            />
            {/* Glass bulb */}
            <ellipse
              cx="0"
              cy="11"
              rx="6.2"
              ry="10"
              fill={b.mid}
              className="animate-twinkle"
              style={{ animationDelay: b.delay }}
            />
            <ellipse
              cx="0"
              cy="10"
              rx="4.2"
              ry="7"
              fill={b.color}
              className="animate-twinkle"
              style={{ animationDelay: b.delay }}
            />
            {/* Specular highlight */}
            <ellipse
              cx="-1.8"
              cy="7"
              rx="1.5"
              ry="3"
              fill="#ffffff"
              opacity="0.85"
            />
          </g>
        ))}
      </svg>

      {/* Top-left 3D ornaments */}
      <div className="hidden items-center gap-2 pl-4 pt-0.5 md:flex">
        <img
          src="/christmas/bell.png"
          alt=""
          className="animate-float-gentle h-9 w-9 drop-shadow-md"
        />
        <img
          src="/christmas/ribbon.png"
          alt=""
          className="animate-float-gentle h-7 w-7 drop-shadow-md"
          style={{ animationDelay: "0.8s" }}
        />
      </div>
    </div>
  );
}

export function HollyDoodle({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <img
      src="/christmas/ribbon.png"
      alt=""
      aria-hidden="true"
      className={`object-contain drop-shadow ${className}`}
    />
  );
}

export function PineTreeVector({
  className = "h-10 w-10",
}: {
  className?: string;
}) {
  return (
    <img
      src="/christmas/tree.png"
      alt=""
      aria-hidden="true"
      className={`object-contain drop-shadow ${className}`}
    />
  );
}

export function CornerPineDoodles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 hidden overflow-hidden lg:block"
    >
      {/* Left: 3D Santa, Mrs. Claus, Reindeer, Elf & Gift */}
      <div className="absolute bottom-3 left-4 flex items-end gap-1.5 opacity-90">
        <img
          src="/christmas/santa.png"
          alt=""
          className="animate-character-bob h-16 w-16 drop-shadow-lg"
        />
        <img
          src="/christmas/mrs_claus.png"
          alt=""
          className="animate-character-bob h-14 w-14 drop-shadow-lg"
          style={{ animationDelay: "0.4s" }}
        />
        <img
          src="/christmas/deer.png"
          alt=""
          className="animate-character-bob h-14 w-14 drop-shadow-lg"
          style={{ animationDelay: "0.8s" }}
        />
        <img
          src="/christmas/elf.png"
          alt=""
          className="animate-character-bob h-12 w-12 drop-shadow-lg"
          style={{ animationDelay: "1.2s" }}
        />
        <img
          src="/christmas/gift.png"
          alt=""
          className="animate-character-bob h-11 w-11 drop-shadow-lg"
          style={{ animationDelay: "1.5s" }}
        />
      </div>

      {/* Right: 3D Cookie, Elf, Snowman & Christmas Tree */}
      <div className="absolute bottom-14 right-4 flex items-end gap-1.5 opacity-90">
        <img
          src="/christmas/cookie.png"
          alt=""
          className="animate-character-bob h-10 w-10 drop-shadow-lg"
          style={{ animationDelay: "0.3s" }}
        />
        <img
          src="/christmas/elf.png"
          alt=""
          className="animate-character-bob h-12 w-12 drop-shadow-lg"
          style={{ animationDelay: "0.7s" }}
        />
        <img
          src="/christmas/snowman.png"
          alt=""
          className="animate-character-bob h-16 w-16 drop-shadow-lg"
          style={{ animationDelay: "1.1s" }}
        />
        <img
          src="/christmas/tree.png"
          alt=""
          className="animate-character-bob h-18 w-18 drop-shadow-lg"
          style={{ animationDelay: "1.5s" }}
        />
      </div>
    </div>
  );
}

export function SnowdriftDivider() {
  return (
    <svg
      viewBox="0 0 600 18"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="my-1 h-3 w-full text-amber-300/30"
    >
      <path
        d="M0,9 Q75,0 150,9 T300,9 T450,9 T600,9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GlossyGiftBoxVector({
  className = "h-20 w-20",
}: {
  className?: string;
}) {
  return (
    <img
      src="/christmas/gift.png"
      alt=""
      aria-hidden="true"
      className={`object-contain drop-shadow-lg ${className}`}
    />
  );
}
