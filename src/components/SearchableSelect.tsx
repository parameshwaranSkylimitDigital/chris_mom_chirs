import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  id?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
}

export function SearchableSelect({
  id,
  options,
  value,
  onChange,
  placeholder = "Select...",
  searchPlaceholder = "Type to search...",
  emptyText = "No matches found",
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const selected = options.find((o) => o.value === value);
  const q = query.trim().toLowerCase();
  const filtered = options.filter(
    (o) =>
      !q ||
      o.label.toLowerCase().includes(q) ||
      (o.sublabel && o.sublabel.toLowerCase().includes(q))
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setQuery("");
        }}
        className="theme-input flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-sm focus:border-amber-400 focus:outline-none"
      >
        <span className={selected ? "truncate" : "text-theme-muted truncate"}>
          {selected
            ? selected.sublabel
              ? `${selected.label} (${selected.sublabel})`
              : selected.label
            : placeholder}
        </span>
        <ChevronDown className="text-theme-muted h-4 w-4 shrink-0" />
      </button>

      {open && (
        <div
          role="listbox"
          className="festive-card absolute z-50 mt-1.5 w-full overflow-hidden rounded-2xl border shadow-2xl"
        >
          <div className="border-b border-[var(--subcard-border)] p-2">
            <div className="relative">
              <Search className="text-theme-muted pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpen(false);
                }}
                placeholder={searchPlaceholder}
                className="theme-input h-8 w-full rounded-xl border pl-8 pr-3 text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="text-theme-muted py-4 text-center text-xs">
                {emptyText}
              </p>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? "bg-red-700 text-white"
                        : "text-theme-primary hover:bg-amber-500/15"
                    }`}
                  >
                    <span className="truncate font-medium">{opt.label}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {opt.sublabel && (
                        <span
                          className={`text-[11px] ${
                            isSelected ? "text-red-100" : "text-theme-muted"
                          }`}
                        >
                          {opt.sublabel}
                        </span>
                      )}
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
